#!/usr/bin/env node
'use strict';

/*
 * Fortune SACCO onboarding server.
 *
 * - Serves a sanitized copy of the raw onboarding HTML at "/" (internal
 *   backend addresses stripped; API calls rewritten to the same-origin "/api").
 * - Proxies "/api/*" to the real backend configured in .env (BACKEND_URL),
 *   so the backend host/port is never visible to browsers.
 * - HTTPS on a fixed port (default 8025) using the cert in certs/, which
 *   keeps camera/liveness (secure context) working. Set HTTPS=false to serve
 *   plain HTTP instead. A self-signed cert triggers the browser warning; use a
 *   trusted certificate in production.
 *
 * Run:  npm start          (or: node server.js)
 * Certs: npm run gen-cert  (if certs/ is missing or expired)
 *
 * Configuration (.env, never committed):
 *   PORT=8025
 *   BACKEND_URL=http://10.10.102.132:8087   (backend origin only, no /api path)
 *   RAW_APP=./Onboarding-KYC-Payment-Recovery.html   (optional)
 */

const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

// --- tiny .env loader (no dependencies) -------------------------------------
function loadDotEnv(file) {
  let txt;
  try { txt = fs.readFileSync(file, 'utf8'); } catch (_) { return; }
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(m[1] in process.env)) process.env[m[1]] = val;
  }
}
loadDotEnv(path.join(__dirname, '..', '.env'));

const PORT = parseInt(process.env.PORT || '8025', 10);
const BACKEND_URL = (process.env.BACKEND_URL || '').replace(/\/+$/, '');
const RAW_APP = path.resolve(__dirname, process.env.RAW_APP || 'Onboarding-KYC-Resume.html');
const INDEX_PATH = path.join(__dirname, 'index.html');
const RAW_BASENAME = path.basename(RAW_APP).toLowerCase();

if (!BACKEND_URL) {
  console.error('BACKEND_URL is not set. Create a .env file (see .env.example), e.g.');
  console.error('  BACKEND_URL=http://10.10.102.132:8087');
  process.exit(1);
}
try { new URL(BACKEND_URL); } catch (_) {
  console.error(`BACKEND_URL is not a valid URL: ${BACKEND_URL}`);
  process.exit(1);
}

// --- build the sanitized public page ----------------------------------------
function sanitizeApp(html) {
  let out = html;
  // Point every API call at the same-origin proxy instead of the raw backend.
  out = out.replace(/apiBase\s*:\s*['"][^'"]*['"]/, "apiBase: '/api'");
  // Scrub leftover internal hosts from comments and leftover literals.
  out = out.replace(/https?:\/\/(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|localhost)(?::\d+)?(?:\/[^\s'"]*)?/gi, '[removed]');
  if (/10\.\d{1,3}\.\d{1,3}\.\d{1,3}|apiBase\s*:\s*['"]https?:/i.test(out)) {
    console.warn('[warn] Sanitized page still looks like it contains a backend host. Review the raw HTML.');
  }
  return out;
}

function buildIndexHtml() {
  if (!fs.existsSync(RAW_APP)) {
    console.error(`Raw app file not found: ${RAW_APP}`);
    console.error('Place the original onboarding HTML there, or set RAW_APP in .env.');
    process.exit(1);
  }
  const html = sanitizeApp(fs.readFileSync(RAW_APP, 'utf8'));
  fs.writeFileSync(INDEX_PATH, html, 'utf8');
  return html;
}

// --- /api proxy --------------------------------------------------------------
const HOP_BY_HOP = new Set([
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade',
]);

function proxy(clientReq, clientRes) {
  let target;
  try {
    target = new URL(clientReq.url, BACKEND_URL);
  } catch (_) {
    clientRes.writeHead(400, { 'content-type': 'application/json' });
    return clientRes.end(JSON.stringify({ error: 'Bad request path' }));
  }

  const mod = target.protocol === 'https:' ? https : http;
  const headers = {};
  for (const [k, v] of Object.entries(clientReq.headers)) {
    if (!HOP_BY_HOP.has(k.toLowerCase())) headers[k] = v;
  }
  headers.host = target.host;

  const preq = mod.request(target, { method: clientReq.method, headers }, (pres) => {
    const rh = {};
    for (const [k, v] of Object.entries(pres.headers)) {
      if (!HOP_BY_HOP.has(k.toLowerCase())) rh[k] = v;
    }
    clientRes.writeHead(pres.statusCode || 502, rh);
    pres.pipe(clientRes);
  });

  preq.setTimeout(120000, () => preq.destroy(new Error('Backend timeout (120s)')));
  preq.on('error', (err) => {
    console.error(`[proxy] ${clientReq.method} ${clientReq.url} -> ${err.message}`);
    if (!clientRes.headersSent) {
      clientRes.writeHead(502, { 'content-type': 'application/json' });
      clientRes.end(JSON.stringify({ error: 'Backend unreachable' }));
    } else {
      clientRes.destroy();
    }
  });

  clientReq.pipe(preq);
}

// --- request handler ---------------------------------------------------------
let indexHtml = '';

function handler(req, res) {
  res.on('finish', () => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url} ${res.statusCode}`);
  });

  let pathname;
  try {
    pathname = new URL(req.url, 'http://placeholder.local').pathname;
  } catch (_) {
    res.writeHead(400, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Bad request' }));
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return proxy(req, res);
  }

  const requested = path.posix.basename(pathname).toLowerCase();
  if (requested === RAW_BASENAME || requested === 'verify-recovery.cjs' || requested === 'verify-resume.cjs' || requested === 'verify-payment-recovery.cjs') {
    res.writeHead(404, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Not found' }));
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && (pathname === '/' || pathname === '/index.html')) {
    const buf = Buffer.from(indexHtml, 'utf8');
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'content-length': buf.length,
      'x-content-type-options': 'nosniff',
    });
    return req.method === 'HEAD' ? res.end() : res.end(buf);
  }

  if (pathname === '/healthz') {
    const body = JSON.stringify({ ok: true });
    res.writeHead(200, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) });
    return req.method === 'HEAD' ? res.end() : res.end(body);
  }

  res.writeHead(404, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
}

// --- startup -----------------------------------------------------------------
indexHtml = buildIndexHtml();

const certPath = path.join(__dirname, '..', 'certs', 'server.crt');
const keyPath = path.join(__dirname, '..', 'certs', 'server.key');
let server;
let scheme;

const httpsDisabled = String(process.env.HTTPS || '').toLowerCase() === 'false';

if (!httpsDisabled && fs.existsSync(certPath) && fs.existsSync(keyPath)) {
  server = https.createServer(
    { cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath) },
    handler
  );
  scheme = 'https';
} else {
  if (!httpsDisabled) {
    console.warn('[warn] certs/server.crt or certs/server.key not found - serving plain HTTP.');
    console.warn('[warn] Camera/liveness needs HTTPS or localhost. Generate certs: npm run gen-cert');
  }
  server = http.createServer(handler);
  scheme = 'http';
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Set PORT in .env to something else.`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Fortune onboarding server running at ${scheme}://0.0.0.0:${PORT}`);
  console.log(`  Page:    ${scheme}://localhost:${PORT}/`);
  const ips = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list || []) {
      if (ni.family === 'IPv4' && !ni.internal) ips.push(ni.address);
    }
  }
  for (const ip of ips) console.log(`  Network: ${scheme}://${ip}:${PORT}/`);
  console.log(`  Proxying /api/* -> ${BACKEND_URL}/api/*`);
});
