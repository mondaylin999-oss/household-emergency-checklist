#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT) || 3011;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const SEED_PATH = path.join(ROOT, 'data', 'seed.json');
const STATE_PATH = path.join(ROOT, 'data', 'state.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.ico': 'image/x-icon',
};

function ensureState() {
  if (!fs.existsSync(STATE_PATH)) {
    fs.copyFileSync(SEED_PATH, STATE_PATH);
  }
}

function readState() {
  ensureState();
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
}

function writeState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function text(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function findItem(state, itemId) {
  for (const scenario of state.scenarios) {
    const item = scenario.items.find((entry) => entry.id === itemId);
    if (item) return { scenario, item };
  }
  return null;
}

function nextItemId(state) {
  let max = 0;
  for (const scenario of state.scenarios) {
    for (const item of scenario.items) {
      const match = String(item.id).match(/(\d+)$/);
      if (match) max = Math.max(max, Number(match[1]));
    }
  }
  return 'custom-' + (max + 1);
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent((urlPath || '/').split('?')[0]);
  const relative = decoded === '/' ? '/index.html' : decoded;
  const resolved = path.normalize(path.join(PUBLIC, relative));
  if (!resolved.startsWith(PUBLIC)) return null;
  return resolved;
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    json(res, 200, { ok: true, app: 'household-emergency-checklist' });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/state') {
    json(res, 200, readState());
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/reset') {
    fs.copyFileSync(SEED_PATH, STATE_PATH);
    json(res, 200, readState());
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/items/toggle') {
    const body = await readBody(req);
    const state = readState();
    const found = findItem(state, body.id);
    if (!found) {
      json(res, 404, { error: 'Item not found' });
      return;
    }
    found.item.done = Boolean(body.done);
    writeState(state);
    json(res, 200, state);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/items') {
    const body = await readBody(req);
    const label = String(body.label || '').trim();
    const scenarioId = String(body.scenarioId || '').trim();
    if (!label || !scenarioId) {
      json(res, 400, { error: 'scenarioId and label are required' });
      return;
    }
    const state = readState();
    const scenario = state.scenarios.find((entry) => entry.id === scenarioId);
    if (!scenario) {
      json(res, 404, { error: 'Scenario not found' });
      return;
    }
    scenario.items.push({
      id: nextItemId(state),
      label,
      done: false,
      owner: String(body.owner || 'Household').trim() || 'Household',
    });
    writeState(state);
    json(res, 201, state);
    return;
  }

  json(res, 404, { error: 'Unknown API route' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }

    if (url.pathname === '/docs/idea-brief.pdf') {
      const pdfPath = path.join(ROOT, 'docs', 'idea-brief.pdf');
      if (!fs.existsSync(pdfPath)) {
        text(res, 404, 'Idea PDF is missing');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/pdf' });
      res.end(fs.readFileSync(pdfPath));
      return;
    }

    const filePath = safePublicPath(url.pathname);
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      text(res, 404, 'Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
  } catch (err) {
    json(res, 500, { error: String(err.message || err) });
  }
});

ensureState();
server.listen(PORT, HOST, () => {
  console.log('Household Emergency Checklist running at http://' + HOST + ':' + PORT);
});
