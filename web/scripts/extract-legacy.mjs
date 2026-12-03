import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rawPath = path.join(__dirname, '..', 'legacy', 'Onboarding-KYC-Resume.html');
const html = fs.readFileSync(rawPath, 'utf8');

const scriptMatch = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/);
if (!scriptMatch) throw new Error('Could not find the onboarding <script> block.');
let script = scriptMatch[1];

script = script.replace(
  /apiBase\s*:\s*'[^']*'/,
  "apiBase: import.meta.env.VITE_API_BASE || '/api'"
);
script = script.replace(
  "document.addEventListener('DOMContentLoaded', App.init);",
  "export { App, Api, Store, Config, UI, Validate, Recovery, SessionManager, SessionActivity, LocationData, captureToken, customerDisplayMessage, ensureNominees, collectNominees };"
);

fs.writeFileSync(path.join(__dirname, '..', 'src', 'onboardingEngine.js'), script, 'utf8');

const styleMatch = html.match(/^\s*<style id="sacco-styles">([\s\S]*?)<\/style>/m);
if (!styleMatch) throw new Error('Could not find the sacco-styles block.');
fs.writeFileSync(path.join(__dirname, '..', 'src', 'styles.css'), styleMatch[1], 'utf8');

console.log('Wrote src/onboardingEngine.js and src/styles.css from Onboarding-KYC-Resume.html');
