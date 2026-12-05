// Copies the web app (the repo's own files) into windows-app/www for the
// desktop build, applying the same app-only tweaks as the Android build
// (android-app/overrides/ and android-app/inject.html). The website is never changed.
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const ROOT = path.dirname(HERE);
const WWW = path.join(HERE, 'www');
const cfg = require('./app.json');
const SKIP = new Set(['.git', '.github', 'android-app', 'windows-app', 'README.md', '.nojekyll', 'node_modules', ...(cfg.skip || [])]);

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW);
for (const name of fs.readdirSync(ROOT)) {
  if (SKIP.has(name)) continue;
  fs.cpSync(path.join(ROOT, name), path.join(WWW, name), { recursive: true });
}

if (!fs.existsSync(path.join(WWW, 'index.html'))) {
  const entry = fs.readdirSync(WWW).find(f => /\.html?$/i.test(f));
  if (!entry) { console.error('::error::no .html file found in repo root'); process.exit(1); }
  console.log('Using ' + entry + ' as the start page');
  fs.copyFileSync(path.join(WWW, entry), path.join(WWW, 'index.html'));
}

const overrides = path.join(ROOT, 'android-app', 'overrides');
if (fs.existsSync(overrides)) fs.cpSync(overrides, WWW, { recursive: true });

const inject = path.join(ROOT, 'android-app', 'inject.html');
if (fs.existsSync(inject)) {
  const f = path.join(WWW, 'index.html');
  const html = fs.readFileSync(f, 'utf8');
  if (!/<head[^>]*>/i.test(html)) { console.error('::error::no <head> tag to inject into'); process.exit(1); }
  fs.writeFileSync(f, html.replace(/<head[^>]*>/i, m => m + '\n' + fs.readFileSync(inject, 'utf8')));
}
console.log('Web files ready: ' + fs.readdirSync(WWW).length + ' entries');
