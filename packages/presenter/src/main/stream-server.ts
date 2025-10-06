import { EventEmitter } from 'events';
import { nanoid } from 'nanoid';
import WebSocket from 'ws';
import QRCode from 'qrcode';
import { StreamConfig, SignalingMessage, DEFAULT_SERVER_PORT } from '@localcast/shared';
import { exec } from 'child_process';
import { promisify } from 'util';
import os from 'os';

const execAsync = promisify(exec);

export class StreamServer extends EventEmitter {
  private ws: WebSocket | null = null;
  private streamId: string = '';
  private serverUrl: string = '';
  private viewerCount: number = 0;
  private config: StreamConfig | null = null;

  constructor() {
    super();
  }

  async start(config: any) {
    this.streamId = nanoid(10);
    this.config = {
      id: this.streamId,
      presenterName: config.presenterName || os.hostname(),
      resolution: config.resolution || '1080p',
      fps: config.fps || 30,
      hasPin: !!config.pin,
      viewerCount: 0,
      createdAt: Date.now()
    };

    // Note: Screen capture will be handled in renderer process

    // Get local IP
    const localIP = await this.getLocalIP();
    const port = config.serverPort || 3000;
    this.serverUrl = `http://${localIP}:${port}`;

    // Connect to signaling server
    await this.connectToSignaling(`ws://${localIP}:${port}`, config.pin);

    // Generate QR code
    const viewerUrl = `${this.serverUrl}?stream=${this.streamId}`;
    const qrCode = await QRCode.toDataURL(viewerUrl);

    return {
      success: true,
      streamId: this.streamId,
      viewerUrl,
      qrCode,
      serverUrl: this.serverUrl
    };
  }

  private async getLocalIP(): Promise<string> {
    const interfaces = os.networkInterfaces();

    for (const name of Object.keys(interfaces)) {
      const iface = interfaces[name];
      if (!iface) continue;

      for (const alias of iface) {
        if (alias.family === 'IPv4' && !alias.internal) {
          return alias.address;
        }
      }
    }

    return 'localhost';
  }

  private async startEmbeddedServer(port: number) {
    // In production, we'd bundle the server and start it here
    // For now, we assume the server is running separately
    // TODO: Bundle and auto-start server
    console.log(`Connecting to server at port ${port}`);
  }

  private async connectToSignaling(wsUrl: string, pin?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(wsUrl);

      this.ws.on('open', () => {
        console.log('Connected to signaling server');

        // Register as presenter
        this.send({
          type: 'offer',
          streamId: this.streamId,
          data: { config: this.config, pin }
        });

        resolve();
      });

      this.ws.on('message', (data: string) => {
        try {
          const message: SignalingMessage = JSON.parse(data.toString());
          this.handleSignalingMessage(message);
        } catch (err) {
          console.error('Error parsing signaling message:', err);
        }
      });

      this.ws.on('error', (err) => {
        console.error('WebSocket error:', err);
        reject(err);
      });

      this.ws.on('close', () => {
        console.log('Disconnected from signaling server');
      });
    });
  }

  private async handleSignalingMessage(message: SignalingMessage) {
    switch (message.type) {
      case 'viewer-count':
        this.viewerCount = message.data.count;
        this.emit('viewer-count', this.viewerCount);
        break;

      case 'join':
      case 'answer':
      case 'ice-candidate':
      case 'leave':
        // Forward all WebRTC signaling to renderer process
        this.emit('signaling-message', message);
        break;
    }
  }

  send(message: SignalingMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  stop() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  getStats() {
    return {
      streamId: this.streamId,
      viewerCount: this.viewerCount,
      config: this.config,
      serverUrl: this.serverUrl
    };
  }
}
