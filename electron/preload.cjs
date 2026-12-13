/**
 * Pont sécurisé entre l'interface de Kairos et le processus principal (aucun accès direct à Node).
 */
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const versionArg = process.argv.find((a) => a.startsWith('--kairos-version='));

contextBridge.exposeInMainWorld('kairosDesktop', {
  version: versionArg ? versionArg.split('=')[1] : '',
  platform: process.platform,
  schedule: (items) => ipcRenderer.invoke('kairos:schedule', items),
  status: () => ipcRenderer.invoke('kairos:status'),
  test: (payload) => ipcRenderer.invoke('kairos:test', payload),
  setAutoLaunch: (enabled) => ipcRenderer.invoke('kairos:set-auto-launch', enabled),
  openExternal: (url) => ipcRenderer.invoke('kairos:open-external', url),
  onNavigate: (cb) => {
    ipcRenderer.on('kairos:navigate', (_e, route) => cb(route));
  },
  onSound: (cb) => {
    ipcRenderer.on('kairos:sound', (_e, kind) => cb(kind));
  },
  onMainError: (cb) => {
    ipcRenderer.on('kairos:main-error', (_e, message) => cb(message));
  },
});
