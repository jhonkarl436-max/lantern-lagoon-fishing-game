import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, join, normalize } from 'node:path';
import { parse } from 'node:url';

const args = process.argv.slice(2);
let port = 8080;
const portIdx = args.indexOf('--port');
if (portIdx !== -1 && args[portIdx + 1]) {
  port = parseInt(args[portIdx + 1], 10) || 8080;
}

const gameRoot = resolve(process.cwd(), 'game');

const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = createServer(async (req, res) => {
  try {
    const parsedUrl = parse(req.url || '/', true);
    let pathname = parsedUrl.pathname || '/';
    if (pathname === '/') pathname = '/index.html';

    const safePath = normalize(join(gameRoot, pathname));
    if (!safePath.startsWith(gameRoot)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden');
      return;
    }

    const data = await readFile(safePath);
    const ext = extname(safePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}/`);
});
