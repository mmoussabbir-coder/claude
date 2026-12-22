// Puts the built demo in a desktop program (Electron).
//
//   npm run desktop:demo                 builds the demo, then the Windows program
//   node scripts/package-desktop.mjs linux     the same for Linux (Steam Deck), from the last build
//
// Result: build/desktop/<name>-<platform>-x64/, a folder that runs as it is (and what Steam wants as a "depot").
// The packager and Electron are fetched when needed, so they weigh nothing on a normal `npm install`.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ELECTRON = '45.8.2';
const PACKAGER = '20.3.1';
const NAME = 'Gravity Protocol Demo';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const platform = process.argv[2] ?? 'win32';
if (!['win32', 'linux'].includes(platform)) {
  console.error('usage: package-desktop.mjs [win32|linux]');
  process.exit(2);
}
const built = path.join(root, 'build/demo');
if (!fs.existsSync(path.join(built, 'index.html'))) {
  console.error('build/demo is missing: run "npm run build:demo" first');
  process.exit(1);
}

const app = path.join(root, 'build', `desktop-app-${platform}`);
fs.rmSync(app, { recursive: true, force: true });
fs.mkdirSync(app, { recursive: true });
for (const file of ['main.cjs', 'preload.cjs', 'icon.png']) fs.copyFileSync(path.join(root, 'electron', file), path.join(app, file));
fs.cpSync(built, path.join(app, 'game'), { recursive: true });
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({ name: 'gravity-protocol-demo', productName: NAME, version, main: 'main.cjs' }, null, 2));

const run = spawnSync(
  'npx',
  [
    '--yes', `@electron/packager@${PACKAGER}`, app, `"${NAME}"`,
    `--platform=${platform}`, '--arch=x64', `--electron-version=${ELECTRON}`,
    `--executable-name="${NAME}"`, `--out=${path.join(root, 'build/desktop')}`, '--overwrite', '--asar',
    `--icon=${path.join(root, 'electron/icon.ico')}`, `--win32metadata.ProductName="${NAME}"`, `--win32metadata.FileDescription="${NAME}"`,
  ].map((arg) => (arg.includes(' ') && !arg.includes('"') ? `"${arg}"` : arg)),
  { stdio: 'inherit', shell: true }
);
process.exitCode = run.status ?? 1;
