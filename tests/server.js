const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8'
};

function startServer(root, mountPrefix = '') {
  const base = path.resolve(root);
  const mountName = mountPrefix.split('/').filter(Boolean).join('/');
  const mount = mountName ? `/${mountName}` : '';
  const server = http.createServer((request, response) => {
    const requestPath = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (mount && requestPath !== mount && requestPath !== `${mount}/` && !requestPath.startsWith(`${mount}/`)) {
      response.writeHead(404); response.end('Not found'); return;
    }
    const pathname = mount ? requestPath.slice(mount.length) || '/' : requestPath;
    const requested = pathname === '/' ? '/index.html' : pathname;
    const target = path.resolve(base, `.${requested}`);
    if (target !== base && !target.startsWith(base + path.sep)) {
      response.writeHead(403); response.end('Forbidden'); return;
    }
    fs.stat(target, (error, stat) => {
      if (error || !stat.isFile()) { response.writeHead(404); response.end('Not found'); return; }
      response.writeHead(200, { 'Content-Type': contentTypes[path.extname(target)] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(response);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, baseURL: `http://127.0.0.1:${address.port}` });
    });
  });
}

async function openApp(page, baseURL, hash = '') {
  await page.goto(`${baseURL}/index.html${hash}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__NUTRINEXO_READY__ === true, { timeout: 10000 });
}

module.exports = { startServer, openApp };
