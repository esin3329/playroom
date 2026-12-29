import { copyFile, mkdir, readdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { runInNewContext } from 'node:vm';

const root = await realpath(new URL('../', import.meta.url));
const output = join(root, '.wrangler-assets');
const files = new Set([
  'index.html', 'style.css', 'games.js', 'manifest.webmanifest', 'favicon.svg',
  'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'moon-forest.webp',
]);

async function source(name) {
  if (typeof name !== 'string' || !/^[\p{L}\p{N}_./-]+$/u.test(name) ||
      name.split('/').some(part => !part || part.startsWith('.') || part.endsWith('.')) ||
      /^(tools|README\.md|wrangler\.jsonc|_headers)(\/|$)/i.test(name)) {
    throw new Error('Invalid public asset path: ' + name);
  }
  const path = await realpath(join(root, name));
  // Reject aliases too, so a public name cannot point to a private file.
  if (relative(root, path) !== name.split('/').join(sep) || !(await stat(path)).isFile()) {
    throw new Error('Expected a regular file inside the repository: ' + name);
  }
  return path;
}

await rm(output, { recursive: true, force: true });
await mkdir(output);

const gallerySource = await readFile(await source('games.js'), 'utf8');
const gamesDecl = gallerySource.match(/^\s*const\s+games\s*=\s*\[[\s\S]*?\]\s*;(?=\s*const\s+list\s*=)/m)?.[0];
if (!gamesDecl) throw new Error('Missing games declaration in games.js');
const games = runInNewContext(gamesDecl + '; games', Object.create(null), { timeout: 1000 });
if (!Array.isArray(games)) throw new Error('Expected a games array');
for (const game of games) files.add(game.art);

// play/에 직접 싣는 게임은 폴더째 배포한다. 정해진 확장자가 아니면 실수로 공개되지 않도록 멈춘다.
for (const entry of await readdir(join(root, 'play'), { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  const name = relative(root, join(entry.parentPath, entry.name)).split(sep).join('/');
  if (!/\.(html|css|js|woff2|txt)$/.test(name)) throw new Error('Unexpected file under play/: ' + name);
  files.add(name);
}
for (const game of games) {
  if (/^play\//.test(game.url) && !files.has(game.url + 'index.html')) throw new Error('Missing local game page: ' + game.url);
}

for (const name of files) {
  const path = await source(name);
  const destination = join(output, name);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(path, destination);
}

await writeFile(join(output, '_headers'), `/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; manifest-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/games.js
  Cache-Control: no-cache
/style.css
  Cache-Control: no-cache
/manifest.webmanifest
  Cache-Control: no-cache
`);

const staged = [...files, '_headers'].sort();
console.log(`Staged ${staged.length} files in .wrangler-assets/`);
console.log(staged.join('\n'));
