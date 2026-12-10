function errorResponse(error, status, reason) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (reason) headers['X-Friends-API-Status'] = reason;
  return new Response(JSON.stringify({ error }), { status, headers });
}

export async function onRequest({ request, env = {} }) {
  const unavailable = (reason) => errorResponse(
    'The community is temporarily unavailable. You can keep exploring.', 503, reason,
  );
  try {
    if (!env.COMMUNITY_WORKER_ORIGIN || !env.COMMUNITY_PROXY_SECRET) return unavailable('configuration');
    const source = new URL(request.url);
    const upstream = new URL(env.COMMUNITY_WORKER_ORIGIN);
    if (upstream.protocol !== 'https:' || upstream.host === source.host) return unavailable('configuration');
    if (!['GET', 'POST'].includes(request.method)) return new Response(null, { status: 405 });
    const write = request.method === 'POST';
    if (write && request.headers.get('Origin') !== source.origin) {
      return errorResponse('Cross-site request blocked.', 403);
    }

    const headers = new Headers({ 'X-Friends-Proxy': env.COMMUNITY_PROXY_SECRET });
    const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)(seventh_session=[a-f0-9]{64})(?:;|$)/)?.[1];
    if (request.headers.get('X-Friends-Session') === 'page') {
      headers.set('X-Friends-Session', 'page');
      const authorization = request.headers.get('Authorization');
      if (authorization && /^Bearer [a-f0-9]{64}$/.test(authorization)) headers.set('Authorization', authorization);
    } else if (cookie) headers.set('Cookie', cookie);
    if (write) {
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
        return errorResponse('Expected JSON.', 415);
      }
      headers.set('Origin', upstream.origin);
      headers.set('Content-Type', 'application/json');
      const ip = request.headers.get('EO-Connecting-IP');
      if (ip && /^[0-9a-f:.]{3,45}$/i.test(ip)) headers.set('X-Friends-Client-IP', ip);
    }

    upstream.pathname = source.pathname.replace(/\/$/, '');
    const body = write ? await request.text() : undefined;
    if (body && body.length > 100000) return errorResponse('Request is too large.', 413);
    const response = await fetch(upstream.href, { method: request.method, headers, ...(write ? { body } : {}), redirect: 'manual' });
    if (!response.headers.get('Content-Type')?.includes('application/json')) return unavailable('upstream-response');
    const reply = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    const session = response.headers.get('Set-Cookie');
    if (session?.startsWith('seventh_session=')) reply.set('Set-Cookie', session);
    return new Response(await response.text(), { status: response.status, headers: reply });
  } catch {
    return unavailable('request-failed');
  }
}
