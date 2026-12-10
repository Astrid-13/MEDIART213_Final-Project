const githubPagesOrigin = 'https://astrid-13.github.io';
const productionOrigin = 'https://astrid13.site';

export async function onRequest({ request, env = {} }) {
  const origin = request.headers.get('Origin');
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  const failure = (error, status, reason) => new Response(JSON.stringify({ error }), {
    status, headers: { ...headers, ...(reason ? { 'X-Friends-API-Status': reason } : {}) },
  });
  const unavailable = (reason) =>
    failure('The community is temporarily unavailable. You can keep exploring.', 503, reason);
  try {
    const source = new URL(request.url);
    const fromGitHub = source.origin === productionOrigin && origin === githubPagesOrigin;
    if (fromGitHub) headers['Access-Control-Allow-Origin'] = githubPagesOrigin;
    if (request.method === 'OPTIONS') {
      if (!fromGitHub) return new Response(null, { status: 403, headers });
      return new Response(null, { status: 204, headers: {
        ...headers,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Friends-Session',
      } });
    }
    if (!env.COMMUNITY_WORKER_ORIGIN || !env.COMMUNITY_PROXY_SECRET) return unavailable('configuration');
    const upstream = new URL(env.COMMUNITY_WORKER_ORIGIN);
    if (upstream.protocol !== 'https:' || upstream.host === source.host) return unavailable('configuration');
    if (!['GET', 'POST'].includes(request.method)) return new Response(null, { status: 405, headers });
    const write = request.method === 'POST';
    const pageSession = request.headers.get('X-Friends-Session') === 'page';
    if ((fromGitHub && !pageSession) || (write && origin !== source.origin && !fromGitHub)) {
      return failure('Cross-site request blocked.', 403);
    }

    const upstreamHeaders = new Headers({ 'X-Friends-Proxy': env.COMMUNITY_PROXY_SECRET });
    const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)(seventh_session=[a-f0-9]{64})(?:;|$)/)?.[1];
    if (pageSession) {
      upstreamHeaders.set('X-Friends-Session', 'page');
      const authorization = request.headers.get('Authorization');
      if (authorization && /^Bearer [a-f0-9]{64}$/.test(authorization)) upstreamHeaders.set('Authorization', authorization);
    } else if (cookie) upstreamHeaders.set('Cookie', cookie);
    if (write) {
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
        return failure('Expected JSON.', 415);
      }
      upstreamHeaders.set('Origin', upstream.origin);
      upstreamHeaders.set('Content-Type', 'application/json');
      const ip = request.headers.get('EO-Connecting-IP');
      if (ip && /^[0-9a-f:.]{3,45}$/i.test(ip)) upstreamHeaders.set('X-Friends-Client-IP', ip);
    }

    upstream.pathname = source.pathname.replace(/\/$/, '');
    const body = write ? await request.text() : undefined;
    if (body && body.length > 100000) return failure('Request is too large.', 413);
    const response = await fetch(upstream.href, { method: request.method, headers: upstreamHeaders, ...(write ? { body } : {}), redirect: 'manual' });
    if (!response.headers.get('Content-Type')?.includes('application/json')) return unavailable('upstream-response');
    const reply = new Headers(headers);
    const session = response.headers.get('Set-Cookie');
    if (session?.startsWith('seventh_session=')) reply.set('Set-Cookie', session);
    return new Response(await response.text(), { status: response.status, headers: reply });
  } catch {
    return unavailable('request-failed');
  }
}
