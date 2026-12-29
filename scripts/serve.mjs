import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const root = process.cwd(),
  port = Number(process.env.PORT || 8000);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let pathname = decodeURIComponent(url.pathname);
      // Also emulate the actual GitHub Pages repository subpath.
      if (pathname === '/PurohitMitra') {
        res.writeHead(302, { Location: '/PurohitMitra/' });
        res.end();
        return;
      }
      if (pathname.startsWith('/PurohitMitra/')) pathname = pathname.slice('/PurohitMitra'.length);
      let target = path.resolve(root, '.' + pathname);
      if (target !== root && !target.startsWith(root + path.sep)) throw Error('Invalid path');
      if ((await stat(target)).isDirectory()) target = path.join(target, 'index.html');
      const data = await readFile(target);
      res.writeHead(200, {
        'Content-Type': types[path.extname(target)] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
    }
  })
  .listen(port, '127.0.0.1', () =>
    console.log(`Purohit Mitra: http://localhost:${port}/PurohitMitra/`),
  );
