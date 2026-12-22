// The desktop program around the game: one window, the built page served from the program's own files,
// saves written next to the user's other game data. See src/game/platform.ts for the page's side.
const { app, BrowserWindow, ipcMain, net, protocol, screen, session, shell, Menu } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const GAME_DIR = path.join(__dirname, 'game');
const ORIGIN = 'game://gravity';
const SAVE_KEY = /^gravity_protocol_[a-z0-9_]{1,80}$/i;
const RESOLUTIONS = { '1920x1080': [1920, 1080], '1280x800': [1280, 800], '1280x720': [1280, 720] };
const DEFAULT_DISPLAY = { fullscreen: true, resolution: 'native', vsync: true, pauseOnBlur: true };

protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

// The game never needs the network: Chromium must not fetch anything on its own either.
app.commandLine.appendSwitch('disable-component-update');

const saveDir = () => path.join(app.getPath('userData'), 'saves');
const displayFile = () => path.join(app.getPath('userData'), 'display.json');

/** Writes through a second file, so a crash or a power cut never leaves half a save. */
function writeSafely(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, content, 'utf8');
  fs.renameSync(`${file}.tmp`, file);
}

function readDisplay() {
  try {
    return { ...DEFAULT_DISPLAY, ...JSON.parse(fs.readFileSync(displayFile(), 'utf8')) };
  } catch {
    return { ...DEFAULT_DISPLAY };
  }
}

const saveFile = (key) => (typeof key === 'string' && SAVE_KEY.test(key) ? path.join(saveDir(), `${key}.json`) : null);

let win = null;

function applyDisplay(prefs) {
  if (!win) return;
  win.setFullScreen(Boolean(prefs.fullscreen));
  const size = RESOLUTIONS[prefs.resolution];
  if (!prefs.fullscreen && size) {
    win.setContentSize(size[0], size[1]);
    win.center();
  }
}

function createWindow() {
  const prefs = readDisplay();
  const area = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: Math.min(1600, area.width),
    height: Math.min(900, area.height),
    minWidth: 960,
    minHeight: 540,
    fullscreen: Boolean(prefs.fullscreen),
    backgroundColor: '#090c1c',
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      spellcheck: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  win.once('ready-to-show', () => win.show());
  win.on('blur', () => win && win.webContents.send('window-blur'));
  win.on('closed', () => (win = null));
  // F11 or Alt+Enter: full screen, as in most games.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    if (input.key === 'F11' || (input.key === 'Enter' && input.alt)) {
      event.preventDefault();
      const next = { ...readDisplay(), fullscreen: !win.isFullScreen() };
      writeSafely(displayFile(), JSON.stringify(next));
      applyDisplay(next);
    }
  });
  // The window only ever shows the game; a link to the Steam page opens in the player's browser.
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${ORIGIN}/`)) event.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://store.steampowered.com/')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  void win.loadURL(`${ORIGIN}/index.html`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  void app.whenReady().then(() => {
  // No dictionary download: the game connects to nothing.
  session.defaultSession.setSpellCheckerLanguages([]);
  session.defaultSession.setSpellCheckerEnabled(false);
    Menu.setApplicationMenu(null);
    protocol.handle('game', (request) => {
      const wanted = path.normalize(path.join(GAME_DIR, decodeURIComponent(new URL(request.url).pathname)));
      if (!wanted.startsWith(GAME_DIR + path.sep) || !fs.existsSync(wanted)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(wanted).toString());
    });
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
}

ipcMain.handle('display:get', () => ({ ...readDisplay(), fullscreen: win ? win.isFullScreen() : true }));
ipcMain.handle('display:set', (_event, prefs) => {
  const next = { ...readDisplay(), ...(prefs && typeof prefs === 'object' ? prefs : {}) };
  writeSafely(displayFile(), JSON.stringify(next));
  applyDisplay(next);
  return next;
});
ipcMain.handle('save:read', (_event, key) => {
  const file = saveFile(key);
  return file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
});
ipcMain.handle('save:write', (_event, key, content) => {
  const file = saveFile(key);
  if (!file || typeof content !== 'string') return false;
  writeSafely(file, content);
  return true;
});
ipcMain.handle('save:delete', (_event, key) => {
  const file = saveFile(key);
  if (!file) return false;
  fs.rmSync(file, { force: true });
  return true;
});
ipcMain.handle('save:list', () => {
  const all = {};
  if (!fs.existsSync(saveDir())) return all;
  for (const name of fs.readdirSync(saveDir())) {
    const key = name.replace(/\.json$/, '');
    if (name.endsWith('.json') && SAVE_KEY.test(key)) all[key] = fs.readFileSync(path.join(saveDir(), name), 'utf8');
  }
  return all;
});
ipcMain.handle('app:quit', () => app.quit());
