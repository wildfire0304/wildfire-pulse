import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchAllMarketData } from './scripts/fetch-market-data.mjs';
import { buildStaticSnapshot } from './scripts/build-static-snapshot.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_PATH = path.join(PUBLIC_DIR, 'data', 'market-snapshot.json');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

let refreshPromise = null;

async function triggerRefresh() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const snap = await fetchAllMarketData();
        await buildStaticSnapshot(snap);
        return snap;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/api/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true, mode: 'local-server', brand: 'Wildfire Pulse', time: new Date().toISOString() }));
      return;
    }

    if (url.pathname === '/api/snapshot' && req.method === 'GET') {
      try {
        const raw = await fs.readFile(DATA_PATH, 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
        res.end(raw);
      } catch {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'snapshot_not_found', message: '请先运行 npm run update' }));
      }
      return;
    }

    if (url.pathname === '/api/refresh' && req.method === 'POST') {
      const snap = await triggerRefresh();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(snap));
      return;
    }

    let relPath = url.pathname === '/' ? '/index.html' : url.pathname;
    relPath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
    const filePath = path.join(PUBLIC_DIR, relPath);

    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    try {
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const cacheHeader = ext === '.json' ? 'no-cache' : 'public, max-age=60';
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cacheHeader });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    }
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'internal_error', message: err.message }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`🔥 Wildfire Pulse（野火看盘）已启动: http://${HOST}:${PORT}`);
  console.log(`📄 紧急静态快照入口: http://${HOST}:${PORT}/static-snapshot.html`);
});
