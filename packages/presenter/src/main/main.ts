import { app, BrowserWindow, desktopCapturer, ipcMain, screen } from 'electron';
import * as path from 'path';
import { StreamServer } from './stream-server';

let mainWindow: BrowserWindow | null = null;
let streamServer: StreamServer | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 500,
    height: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    title: 'LocalCast Presenter',
    resizable: false
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (streamServer) {
      streamServer.stop();
    }
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('get-sources', async () => {
  const sources = await desktopCapturer.getSources({
    types: ['window', 'screen'],
    thumbnailSize: { width: 150, height: 150 }
  });

  return sources.map(source => ({
    id: source.id,
    name: source.name,
    thumbnail: source.thumbnail.toDataURL()
  }));
});

ipcMain.handle('get-displays', async () => {
  const displays = screen.getAllDisplays();
  return displays.map(display => ({
    id: display.id,
    bounds: display.bounds,
    workArea: display.workArea,
    scaleFactor: display.scaleFactor,
    isPrimary: display.bounds.x === 0 && display.bounds.y === 0
  }));
});

ipcMain.handle('start-stream', async (event, config) => {
  try {
    if (!streamServer) {
      streamServer = new StreamServer();

      // Forward signaling messages to renderer
      streamServer.on('signaling-message', (message) => {
        mainWindow?.webContents.send('signaling-message', message);
      });

      // Send viewer count updates to renderer
      streamServer.on('viewer-count', (count: number) => {
        mainWindow?.webContents.send('viewer-count-update', count);
      });
    }

    const result = await streamServer.start(config);
    return result;
  } catch (err: any) {
    console.error('Failed to start stream:', err);
    return { success: false, error: err.message };
  }
});

// Handle signaling from renderer (WebRTC messages)
ipcMain.handle('send-signaling', async (event, message) => {
  if (streamServer) {
    streamServer.send(message);
  }
});

ipcMain.handle('stop-stream', async () => {
  if (streamServer) {
    streamServer.stop();
    streamServer = null;
  }
  return { success: true };
});

ipcMain.handle('get-stream-stats', async () => {
  if (streamServer) {
    return streamServer.getStats();
  }
  return null;
});
