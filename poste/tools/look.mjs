// Looks at the game: builds this copy of it, plays what it is told, takes pictures.
//   node tools/look.mjs OUT 1-3 2-4          each room from end to end, one sheet per room
//   node tools/look.mjs OUT 1-3@12,10        that place, Léon standing there
//   node tools/look.mjs OUT card=5 title last
//   node tools/look.mjs OUT --run play.mjs   default export: async ({ page, open, quick, shot, bot }) => { await open('1-7'); await quick([[0.5, { x: 1 }]]); await shot('a'); }
//   --bot test/bots/fox.ts                   its exports are at `window.bot` in the page: await page.evaluate(() => window.quick([[4, window.bot.fox]]))
//   --size 1280x720                          pictures are JPEG, numbered in the order taken; `quick` keys: x, y, jump, dive, or a function (w) => keys given as text
// Time goes by only when `quick` is asked: 60 pictures a second, always the same.
import { build } from 'vite';
import * as esbuild from 'esbuild';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(process.env.PLAYWRIGHT ?? '/opt/node22/lib/node_modules/playwright'); }
const args = process.argv.slice(2), out = path.resolve(args.shift() ?? 'look'), take = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; }, run = take('--run'), bot = take('--bot'), [W, H] = take('--size', '1280x720').split('x').map(Number), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dist = path.join(out, '.site');
fs.mkdirSync(out, { recursive: true }); await build({ root, logLevel: 'error', configFile: path.join(root, 'vite.config.ts'), build: { outDir: dist, emptyOutDir: true, minify: false } });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' }, srv = http.createServer((q, r) => { const f = path.join(dist, q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); await new Promise((k) => srv.listen(0, k));
const base = `http://localhost:${srv.address().port}/`, b = await pw.chromium.launch({ channel: 'chromium', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-vulkan-surface'] }), page = await b.newPage({ viewport: { width: W, height: H }, locale: 'fr-FR' });
page.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('console:', m.text().slice(0, 300)); }); page.setDefaultTimeout(60000);
const botCode = bot ? (await esbuild.build({ entryPoints: [path.resolve(bot)], bundle: true, write: false, format: 'iife', globalName: 'bot', platform: 'browser' })).outputFiles[0].text + ';window.bot=bot;' : ''; let n = 0;
const go = async (q) => { await page.goto(`${base}?script&${q}`); await page.waitForFunction(() => window.ready, null, { timeout: 60000 }); if (botCode) await page.addScriptTag({ content: botCode }); };
const open = (room, x, y) => go(`room=${room}${x === undefined ? '' : `&x=${x}&y=${y}`}`), shot = async (name = '') => { const f = path.join(out, `${String(n++).padStart(2, '0')}${name && '-'}${name}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 86 }); console.log(f); }, quick = (steps) => page.evaluate((s) => window.quick(s.map(([t, i]) => [t, typeof i === 'string' ? (0, eval)(`(${i})`) : i])), steps);
try {
  if (run) await (await import(pathToFileURL(path.resolve(run)).href)).default({ page, open, go, quick, shot });
  for (const a of args) {
    if (/^(card=\d|title|last)$/.test(a)) { await go(a.includes('=') ? a : `${a}=1`); await quick([[0.2, {}]]); await shot(a.replace('=', '')); continue; }
    const [id, at] = a.split('@'); if (at) { const [x, y] = at.split(','); await open(id, x, y); await quick([[0.3, {}]]); await shot(id); continue; }
    await open(id); await quick([[0.1, {}]]); const cols = await page.evaluate(() => window.world().room.cols), rows = await page.evaluate(() => window.world().room.rows), wide = (14.4 * W) / H; for (let x = wide / 2; ; x += wide - 1) { for (let y = rows - 7.2; ; y -= 12.5) { await page.evaluate(([X, Y]) => window.glance(X, Y), [x, y]); await shot(`${id}-${Math.round(x)}`); if (y - 7.2 <= 0) break; } if (x + wide / 2 >= cols) break; }
  }
} finally { await b.close(); srv.close(); }
