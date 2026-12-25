const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('proScreenDesktop', {
  isDesktop: true,
  platform: process.platform,
  getDesktopSources: () => ipcRenderer.invoke('proscreen:get-sources'),
  selectDesktopSource: (sourceId) => ipcRenderer.invoke('proscreen:select-source', sourceId),
});
