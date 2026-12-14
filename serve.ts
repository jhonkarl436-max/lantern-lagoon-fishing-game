import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { dirname } from 'node:path';

const __filename: string = fileURLToPath(import.meta.url);
const __dirname: string = dirname(__filename);

const PORT: number = Number(process.env.PORT ?? 8080);
const gameDir: string = join(__dirname, 'game');

const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = createServer((req: IncomingMessage, res: ServerResponse) => {
  const urlObj = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  let pathname = urlObj.pathname;
  if (pathname === '/') {
    pathname = '/index.html';
  }

  const safePath = normalize(join(gameDir, pathname));
  if (!safePath.startsWith(gameDir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('403 Forbidden');
    return;
  }

  readFile(safePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('404 Not Found');
      return;
    }

    const ext = extname(safePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store'
    });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});
