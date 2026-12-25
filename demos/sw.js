// Entrega os pedidos de cada demo ao app que roda na aba dela.
// Endereço de um app em execução: <site>/demos/<app>/~<sessao>/<rota>
const RUN = /^(.*\/demos\/([\w-]+)\/~(\w+))(\/.*)?$/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const m = RUN.exec(url.pathname);
  if (m) {
    if (!m[4]) { event.respondWith(Response.redirect(url.pathname + '/' + url.search, 302)); return; }
    event.respondWith(route(event.request, m[2], m[3], m[1], m[4], url));
    return;
  }
  if (event.request.mode === 'navigate' || !event.clientId) return;
  event.respondWith((async () => {
    const client = await self.clients.get(event.clientId);
    const c = client && RUN.exec(new URL(client.url).pathname);
    if (!c) return fetch(event.request);
    return route(event.request, c[2], c[3], c[1], url.pathname, url);
  })());
});

async function route(request, app, id, prefix, path, url) {
  const headers = {};
  request.headers.forEach((v, k) => { headers[k] = v; });
  if (request.referrer) headers.referer = request.referrer;
  const body = ['GET', 'HEAD'].includes(request.method) ? null : await request.arrayBuffer();
  const msg = { type: 'demo-request', id, method: request.method, prefix, path, query: url.search.slice(1), headers, body, origin: url.origin };
  const windows = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
    .filter((c) => new URL(c.url).pathname.includes(`/demos/${app}/`) && !RUN.test(new URL(c.url).pathname));
  if (!windows.length) return expired();
  const reply = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 60000);
    for (const w of windows) {
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) => { clearTimeout(timer); resolve(e.data); };
      w.postMessage(msg, [ch.port2]);
    }
  });
  if (!reply) return expired();
  const h = new Headers();
  for (const [k, v] of reply.headers) { try { h.append(k, v); } catch {} }
  if (reply.status >= 300 && reply.status < 400 && h.get('location')) {
    return Response.redirect(new URL(h.get('location'), url).href, reply.status);
  }
  return new Response([204, 304].includes(reply.status) ? null : reply.body, { status: reply.status, headers: h });
}

function expired() {
  return new Response('<!doctype html><meta charset="utf-8"><body style="font:16px sans-serif;padding:3rem">Esta demonstração foi encerrada. Volte ao portfólio e abra de novo.', { status: 410, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
