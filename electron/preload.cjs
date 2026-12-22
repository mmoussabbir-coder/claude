// What the game page may ask the desktop program: the PlatformBridgeAPI of src/game/platform.ts.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gravityPlatform', {
  isElectron: true,
  getDisplay: () => ipcRenderer.invoke('display:get'),
  setDisplay: (prefs) => ipcRenderer.invoke('display:set', prefs),
  readSave: (key) => ipcRenderer.invoke('save:read', key),
  writeSave: (key, content) => ipcRenderer.invoke('save:write', key, content),
  deleteSave: (key) => ipcRenderer.invoke('save:delete', key),
  listSaves: () => ipcRenderer.invoke('save:list'),
  quit: () => ipcRenderer.invoke('app:quit'),
  onWindowBlur: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('window-blur', listener);
    return () => ipcRenderer.removeListener('window-blur', listener);
  },
});
