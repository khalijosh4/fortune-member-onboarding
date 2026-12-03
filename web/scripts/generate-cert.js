#!/usr/bin/env node
'use strict';

/*
 * Regenerates the self-signed dev certificate in certs/ (valid 5 years).
 * The cert only enables HTTPS for local/LAN use so the browser grants
 * camera access (secure context). Browsers will show a one-time warning
 * for self-signed certs - visitors click Advanced -> Proceed.
 *
 * Setup: npm install   (installs the selfsigned dev dependency)
 * Run:   npm run gen-cert
 */

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

let selfsigned;
try {
  selfsigned = require('selfsigned');
} catch (_) {
  console.error('Missing dependency. Run: npm install');
  process.exit(1);
}

const outDir = path.join(__dirname, '..', 'certs');
fs.mkdirSync(outDir, { recursive: true });

const localIps = [];
for (const list of Object.values(os.networkInterfaces())) {
  for (const ni of list || []) {
    if (ni.family === 'IPv4' && !ni.internal) localIps.push(ni.address);
  }
}

const altNames = [
  { type: 2, value: 'localhost' },
  { type: 7, ip: '127.0.0.1' },
  { type: 7, ip: '::1' },
  ...localIps.map((ip) => ({ type: 7, ip })),
];

selfsigned
  .generate([{ name: 'commonName', value: 'localhost' }], {
    keySize: 2048,
    days: 1825,
    algorithm: 'sha256',
    extensions: [
      { name: 'basicConstraints', cA: true },
      { name: 'keyUsage', digitalSignature: true, keyEncipherment: true },
      { name: 'extKeyUsage', serverAuth: true },
      { name: 'subjectAltName', altNames },
    ],
  })
  .then((pems) => {
    fs.writeFileSync(path.join(outDir, 'server.key'), pems.private, 'utf8');
    fs.writeFileSync(path.join(outDir, 'server.crt'), pems.cert, 'utf8');
    console.log('SANs:', altNames.map((a) => a.value || a.ip).join(', '));
    console.log('Wrote certs/server.key and certs/server.crt (valid 5 years).');
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
