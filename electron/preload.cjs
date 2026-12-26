const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('proScreenDesktop', {
  isDesktop: true,
  platform: process.platform,
  getDesktopSources: () => ipcRenderer.invoke('proscreen:get-sources'),
  selectDesktopSource: (sourceId) => ipcRenderer.invoke('proscreen:select-source', sourceId),
  setWindowMode: (mode) => ipcRenderer.invoke('proscreen:set-window-mode', mode),
  windowControl: (action) => ipcRenderer.invoke('proscreen:window-control', action),
  showCountdownOverlay: (value, hintText) =>
    ipcRenderer.invoke('proscreen:countdown-overlay', value, hintText),
  onGlobalStopRecording: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('proscreen:global-stop-recording', listener);
    return () => ipcRenderer.removeListener('proscreen:global-stop-recording', listener);
  },
  onRequestViewMode: (callback) => {
    const listener = (_event, mode) => callback(mode);
    ipcRenderer.on('proscreen:request-view-mode', listener);
    return () => ipcRenderer.removeListener('proscreen:request-view-mode', listener);
  },
});
