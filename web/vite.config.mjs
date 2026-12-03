import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '');
  const backend = (env.BACKEND_URL || '').replace(/\/+$/, '');
  const cert = path.join(root, 'certs', 'server.crt');
  const key = path.join(root, 'certs', 'server.key');
  // HTTPS by default (camera/liveness needs a secure context). Set HTTPS=false
  // to serve plain HTTP. On a self-signed cert the browser shows the usual
  // "not private" warning; in production use a trusted certificate instead.
  const httpsDisabled = env.HTTPS === 'false' || process.env.HTTPS === 'false';
  const https = !httpsDisabled && fs.existsSync(cert) && fs.existsSync(key)
    ? { cert: fs.readFileSync(cert), key: fs.readFileSync(key) }
    : undefined;

  const proxy = backend ? {
    '/api': {
      target: backend,
      changeOrigin: true,
      secure: false,
    },
  } : undefined;

  return {
    plugins: [react()],
    envDir: root,
    server: {
      host: '0.0.0.0',
      port: 8025,
      strictPort: true,
      https,
      proxy,
    },
    preview: {
      host: '0.0.0.0',
      port: 8025,
      strictPort: true,
      https,
      proxy,
    },
  };
});
