import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  getSources: () => ipcRenderer.invoke('get-sources'),
  getDisplays: () => ipcRenderer.invoke('get-displays'),
  startStream: (config: any) => ipcRenderer.invoke('start-stream', config),
  stopStream: () => ipcRenderer.invoke('stop-stream'),
  getStreamStats: () => ipcRenderer.invoke('get-stream-stats'),
  sendSignaling: (message: any) => ipcRenderer.invoke('send-signaling', message),
  onViewerCountUpdate: (callback: (count: number) => void) => {
    ipcRenderer.on('viewer-count-update', (_, count) => callback(count));
  },
  onSignalingMessage: (callback: (message: any) => void) => {
    ipcRenderer.on('signaling-message', (_, message) => callback(message));
  }
});
