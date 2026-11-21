const path = require('node:path');
const fs = require('node:fs/promises');
const { isInternal, HOME_URL } = require('./navigation.cjs');

const DEFAULT_API = 'https://api.deenislam.app';
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://accounts.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https: http://localhost:6002 http://127.0.0.1:6002",
  "connect-src 'self' https: http://localhost:6002 http://127.0.0.1:6002",
  "media-src 'self' blob: https: http://localhost:6002 http://127.0.0.1:6002",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://accounts.google.com",
  "object-src 'none'", "base-uri 'none'", "form-action 'self'",
].join('; ');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg',
};

function getApiBase(isPackaged, override) {
  const url = new URL(override || (isPackaged ? DEFAULT_API : 'http://localhost:6002'));
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) ||
      url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('Desktop API must be an HTTPS origin or a local HTTP origin.');
  }
  return url.origin;
}

function resolveAsset(root, pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes('\\') || decoded.includes('\0') || decoded.includes(':')) return null;
  const file = path.resolve(root, '.' + decoded);
  const relative = path.relative(root, file);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return file;
}

function createAppHandler({ root, apiBase, fetchApi }) {
  return async request => {
    const url = new URL(request.url);
    if (!isInternal(url.href, HOME_URL)) return new Response('Forbidden', { status: 403 });
    if (url.pathname.startsWith('/api/')) {
      // Only the configured backend can receive API requests. No arbitrary URL
      // forwarding, renderer filesystem access or permissive CORS is exposed.
      const headers = new Headers(request.headers);
      for (const name of [...headers.keys()]) {
        if (['host', 'origin', 'referer', 'cookie', 'content-length', 'accept-encoding'].includes(name) || name.startsWith('sec-')) headers.delete(name);
      }
      try {
        const response = await fetchApi(apiBase + url.pathname + url.search, {
          method: request.method, headers, redirect: 'error', signal: request.signal,
          ...(!['GET', 'HEAD'].includes(request.method) ? { body: Buffer.from(await request.arrayBuffer()) } : {}),
        });
        const responseHeaders = new Headers(response.headers);
        // A website 404 or reverse-proxy HTML page is not an API response.
        // Surface a connection error instead of letting every screen fail JSON parsing.
        const type = responseHeaders.get('content-type') || '';
        if (!type.includes('application/json') && !type.includes('text/event-stream') && type.includes('text/html')) {
          console.error('[desktop] API returned HTML:', apiBase + url.pathname, response.status);
          return Response.json({message:'The content server is unavailable. Please try again later.'}, {status:502});
        }
        for (const name of ['content-encoding', 'content-length', 'set-cookie']) responseHeaders.delete(name);
        responseHeaders.set('Cache-Control', 'no-store');
        return new Response(response.body, { status: response.status, headers: responseHeaders });
      } catch (error) {
        console.error('[desktop] API connection failed:', apiBase + url.pathname, error.message);
        return Response.json({ message: 'Unable to connect. Online content requires an internet connection or a running API server.' }, { status: 503 });
      }
    }
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
    let file = resolveAsset(root, url.pathname);
    if (!file) return new Response('Forbidden', { status: 403 });
    try {
      if (!(await fs.stat(file)).isFile()) file = path.join(root, 'index.html');
    } catch {
      // Client-side routes, including detail pages, load the same local UI.
      // Missing resources must stay 404 instead of returning HTML as JavaScript.
      if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/images/') || path.extname(url.pathname)) {
        return new Response('Not found', { status: 404 });
      }
      file = path.join(root, 'index.html');
    }
    try {
      const bytes = await fs.readFile(file);
      return new Response(request.method === 'HEAD' ? null : bytes, { headers: {
        'Content-Type': MIME_TYPES[path.extname(file)] || 'application/octet-stream',
        'Content-Security-Policy': CSP,
        'X-Content-Type-Options': 'nosniff',
      } });
    } catch { return new Response('Local app files are missing. Run npm run build:ui.', { status: 500 }); }
  };
}

module.exports = { DEFAULT_API, getApiBase, resolveAsset, createAppHandler };
