const encoder = new TextEncoder();
const sessionAge = 30 * 86400;
const hex = (bytes) => Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, '0')).join('');
const random = (length) => hex(crypto.getRandomValues(new Uint8Array(length)));
const digest = async (text) => hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

function json(payload, status = 200, token) {
  const headers = { 'Cache-Control': 'no-store' };
  if (token !== undefined) headers['Set-Cookie'] = 'seventh_session=' + token
    + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + (token ? sessionAge : 0);
  return Response.json(payload, { status, headers });
}

async function sign(secret, value) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}

async function passwordHash(secret, password, salt) {
  const material = await sign(secret, password);
  const key = await crypto.subtle.importKey('raw', encoder.encode(material), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100000,
  }, key, 256));
}

function equalHash(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function parseNote(data) {
  const { color, shape, drawing = '', outline = '', sticker = '' } = data;
  const body = typeof data.body === 'string' ? data.body.trim() : '';
  if (!['butter', 'rose', 'mint', 'blue', 'lilac'].includes(color)
    || !['square', 'circle', 'heart', 'triangle', 'star', 'cloud', 'custom'].includes(shape)
    || typeof drawing !== 'string' || (drawing && !/^data:image\/png;base64,[A-Za-z0-9+/=]{1,90000}$/.test(drawing))
    || typeof outline !== 'string' || (outline && !/^(?:\d{1,3}% \d{1,3}%, ){2,127}\d{1,3}% \d{1,3}%$/.test(outline))
    || (shape === 'custom' && !outline)
    || typeof sticker !== 'string' || sticker.length > 12 || body.length > 160 || !(drawing || sticker || body)) {
    fail(400, 'Check the shape, color, and content of your note.');
  }
  return { color, shape, drawing, outline, sticker, body };
}

function cleanProfile(data) {
  const patch = {};
  if (typeof data.name === 'string' && data.name.length <= 48) patch.name = data.name;
  if (typeof data.outfit === 'string' && /^(women|men)-[0-7]$/.test(data.outfit)) patch.outfit = data.outfit;
  const outfit = data.outfit;
  const styles = {
    women: { hair: ['layers', 'waves', 'updo', 'curls', 'fringe', 'ponytail'], clothing: ['bridal', 'pink', 'plaid', 'shawl', 'apron', 'greenDress', 'yellowDress', 'catwoman', 'supergirl', 'halloweenDress'] },
    men: { hair: ['side', 'swept', 'crop', 'curls', 'middle', 'buzz'], clothing: ['bunny', 'layers', 'layersJoey', 'ross', 'referee', 'racing', 'tweed', 'superman', 'spudnik', 'joeyAsChandler', 'santa'] },
  };
  if (outfit && Object.hasOwn(styles, outfit.style) && ['fair', 'golden', 'deep'].includes(outfit.skin)
    && styles[outfit.style].hair.includes(outfit.hair) && styles[outfit.style].clothing.includes(outfit.clothing)) {
    const { style, skin, hair, clothing } = outfit;
    patch.outfit = { style, skin, hair, clothing };
  }
  if (['classic', 'christmas', 'thanksgiving', 'halloween'].includes(data.edition)) patch.edition = data.edition;
  if (typeof data.boarding === 'boolean') patch.boarding = data.boarding;
  for (const key of ['discoveries', 'pieces']) {
    if (Array.isArray(data[key])) patch[key] = [...new Set(data[key].filter((s) =>
      typeof s === 'string' && /^[a-z0-9-]{1,60}$/.test(s)))].slice(0, 100);
  }
  return patch;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!path.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
    const sql = (query, ...args) => env.DB.prepare(query).bind(...args);
    const unavailable = 'The community is temporarily unavailable. You can keep exploring.';
    try {
      if (!env.DB || !env.SESSION_SECRET) return json({ error: unavailable }, 503);
      if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
      const proxied = Boolean(env.COMMUNITY_PROXY_SECRET
        && equalHash(env.COMMUNITY_PROXY_SECRET, request.headers.get('X-Friends-Proxy') || ''));
      if (env.COMMUNITY_PROXY_SECRET && !proxied) return json({ error: 'Forbidden.' }, 403);
      const write = request.method === 'POST';
      if (write && request.headers.get('Origin') !== url.origin) return json({ error: 'Cross-site request blocked.' }, 403);
      const body = write ? await request.text() : '';
      if (body.length > 100000) return json({ error: 'Request is too large.' }, 413);
      let data;
      try { data = write ? JSON.parse(body) : {}; }
      catch { return json({ error: 'Invalid request.' }, 400); }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'Invalid request.' }, 400);

      const pageSession = request.headers.get('X-Friends-Session') === 'page';
      const credentialToken = pageSession
        ? request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
        : request.headers.get('Cookie')?.match(/(?:^|;\s*)seventh_session=([a-f0-9]{64})(?:;|$)/)?.[1];
      const token = credentialToken ? await digest(credentialToken) : '';
      const owner = credentialToken ? await sql(
        'SELECT a.id,a.login,a.profile FROM accounts a JOIN sessions s ON a.id=s.owner WHERE s.token=? AND s.created>unixepoch()-?',
        token, sessionAge).first() : null;
      if (write && ['/api/register', '/api/login'].includes(path)) {
        const login = typeof data.login === 'string' ? data.login.trim().normalize('NFC') : '';
        const password = typeof data.password === 'string' ? data.password : '';
        if (login.length < 2 || login.length > 48 || /[\x00-\x1f]/.test(login)
          || password.length < 8 || password.length > 128) fail(400, 'Enter a name and a password of at least 8 characters.');
        const client = proxied ? request.headers.get('X-Friends-Client-IP') || 'proxy:' + login.toLowerCase()
          : request.headers.get('CF-Connecting-IP') || 'local';
        const subject = await sign(env.SESSION_SECRET, 'limit:' + client);
        const bucket = Math.floor(Date.now() / 900000);
        const throttle = await sql(`INSERT INTO auth_limits VALUES (?,?,1)
          ON CONFLICT(subject) DO UPDATE SET attempts=CASE WHEN window=excluded.window THEN attempts+1 ELSE 1 END,
          window=excluded.window RETURNING attempts`, subject, bucket).first();
        if (throttle?.attempts > 12) fail(429, 'Too many attempts. Try again later.');
        const credential = await sign(env.SESSION_SECRET, 'identity:' + login.toLowerCase() + '\0' + password);
        let id;
        if (path === '/api/register') {
          const salt = random(16);
          const passwordDigest = await passwordHash(env.SESSION_SECRET, password, salt);
          const created = await sql(
            'INSERT INTO accounts(login,credential,salt,password) VALUES(?,?,?,?) ON CONFLICT(credential) DO NOTHING RETURNING id',
            login, credential, salt, passwordDigest).first();
          if (!created) fail(409, 'That name and password are already in use. Choose a different password.');
          id = created.id;
        } else {
          const account = await sql('SELECT id,salt,password FROM accounts WHERE credential=?', credential).first();
          const passwordDigest = await passwordHash(env.SESSION_SECRET, password, account?.salt || '0'.repeat(32));
          if (!equalHash(passwordDigest, account?.password || '')) fail(401, 'Name or password is incorrect.');
          id = account.id;
        }
        const newToken = random(32);
        await env.DB.batch([
          sql('DELETE FROM sessions WHERE created<=unixepoch()-?', sessionAge),
          sql('DELETE FROM auth_limits WHERE window<?', bucket - 2),
          sql('INSERT INTO sessions(token,owner) VALUES(?,?)', await digest(newToken), id),
        ]);
        return pageSession ? json({ account: login, token: newToken }) : json({ account: login }, 200, newToken);
      }
      if (write && path === '/api/logout') {
        if (credentialToken) await sql('DELETE FROM sessions WHERE token=?', token).run();
        return json({ ok: true }, 200, pageSession ? undefined : '');
      }
      if (write && !owner) fail(401, 'Sign in through Profile to share or save across devices.');
      if (path === '/api/profile') {
        if (!owner) return json({ account: null });
        if (write) {
          const patch = cleanProfile(data);
          if (!owner.profile) fail(503, unavailable);
          // Merge collectibles atomically against the current database row, not the
          // potentially stale profile read at the beginning of this request.
          const collections = ['discoveries', 'pieces'].filter(key => Array.isArray(patch[key]));
          const args = [];
          const updates = collections.map(key => {
            const incoming = JSON.stringify(patch[key]);
            delete patch[key];
            args.push('$.' + key, '$.' + key, incoming);
            return `?, json((SELECT json_group_array(value) FROM (
              SELECT value FROM json_each(accounts.profile, ?) WHERE type='text'
              UNION SELECT value FROM json_each(?) WHERE type='text'
            )))`;
          });
          const base = 'json_patch(profile,?)';
          const expression = updates.length ? 'json_set(' + base + ',' + updates.join(',') + ')' : base;
          await sql('UPDATE accounts SET profile=' + expression + ' WHERE id=?',
            JSON.stringify(patch), ...args, owner.id).run();
          return json({ ok: true });
        }
        const activity = await sql(
          "SELECT clip,kind FROM reactions WHERE owner=? UNION SELECT clip,'comment' FROM comments WHERE owner=?", owner.id, owner.id).all();
        return json({ account: owner.login, accountId: owner.id, profile: JSON.parse(owner.profile), activity: activity.results });
      }
      if (path === '/api/board') {
        if (!write) {
          const rows = await sql('SELECT n.id,n.note,n.owner,a.login FROM notes n JOIN accounts a ON a.id=n.owner ORDER BY n.id DESC LIMIT 200').all();
          const mine = owner ? await sql('SELECT id,note,owner,? AS login FROM notes WHERE owner=? ORDER BY id DESC', owner.login, owner.id).all() : { results: [] };
          const notes = [...new Map([...rows.results, ...mine.results].map((row) => [row.id, row])).values()]
            .sort((a, b) => b.id - a.id)
            .map((row) => ({ ...JSON.parse(row.note), id: row.id, mine: owner?.id === row.owner, author: row.login }));
          return json({ notes });
        }
        if (Number.isSafeInteger(data.delete)) await sql('DELETE FROM notes WHERE id=? AND owner=?', data.delete, owner.id).run();
        else await sql('INSERT INTO notes(owner,note) VALUES(?,?)', owner.id, JSON.stringify(parseNote(data))).run();
        return json({ ok: true });
      }
      const match = /^\/api\/clips\/((?:classic|christmas|thanksgiving|halloween)-[a-z-]{1,35})$/.exec(path);
      if (!match) return json({ error: 'Not found.' }, 404);
      const clip = match[1];
      if (!write) {
        const [comments, counts, own] = await env.DB.batch([
          sql('SELECT a.login AS author,c.body FROM comments c JOIN accounts a ON a.id=c.owner WHERE c.clip=? ORDER BY c.id DESC LIMIT 100', clip),
          sql('SELECT kind,COUNT(*) AS n FROM reactions WHERE clip=? GROUP BY kind', clip),
          sql('SELECT kind FROM reactions WHERE clip=? AND owner=?', clip, owner?.id ?? -1),
        ]);
        return json({ comments: comments.results, counts: Object.fromEntries(counts.results.map((r) => [r.kind, r.n])),
          own: own.results.map((r) => r.kind) });
      }
      if (data.kind === 'comment') {
        const message = typeof data.body === 'string' ? data.body.trim() : '';
        if (!message || message.length > 500) fail(400, 'Comments must be 1–500 characters.');
        await sql('INSERT INTO comments(owner,clip,body) VALUES(?,?,?)', owner.id, clip, message).run();
      } else if (['like', 'save'].includes(data.kind) && typeof data.enabled === 'boolean') {
        if (data.enabled) await sql('INSERT OR IGNORE INTO reactions VALUES(?,?,?)', owner.id, clip, data.kind).run();
        else await sql('DELETE FROM reactions WHERE owner=? AND clip=? AND kind=?', owner.id, clip, data.kind).run();
      } else fail(400, 'Unknown reaction.');
      return json({ ok: true });
    } catch (error) {
      return json({ error: error.status ? error.message : unavailable }, error.status || 503);
    }
  },
};
