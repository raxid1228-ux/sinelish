const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('proScreenDesktop', {
  isDesktop: true,
  platform: process.platform,
});
