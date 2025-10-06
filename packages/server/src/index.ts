import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import cors from 'cors';
import { nanoid } from 'nanoid';
import { SignalingMessage, StreamConfig, ViewerInfo } from '@localcast/shared';
import { MDNSService } from './mdns';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.use(cors());
app.use(express.json());

interface StreamSession {
  config: StreamConfig;
  presenter: WebSocket;
  viewers: Map<string, { ws: WebSocket; info: ViewerInfo }>;
  pin?: string;
}

class SignalingServer {
  private streams: Map<string, StreamSession> = new Map();
  private mdnsService: MDNSService;
  private port: number;

  constructor(port: number = 8080) {
    this.port = port;
    this.mdnsService = new MDNSService(port);
  }

  start() {
    wss.on('connection', (ws: WebSocket, req) => {
      console.log('New WebSocket connection');

      ws.on('message', (data: string) => {
        try {
          const message: SignalingMessage = JSON.parse(data);
          this.handleMessage(ws, message);
        } catch (err) {
          console.error('Error parsing message:', err);
        }
      });

      ws.on('close', () => {
        this.handleDisconnect(ws);
      });
    });

    // Health check endpoint
    app.get('/health', (req, res) => {
      res.json({ status: 'ok', streams: this.streams.size });
    });

    // Get active streams
    app.get('/api/streams', (req, res) => {
      const streams = Array.from(this.streams.values()).map(session => ({
        ...session.config,
        hasPin: !!session.pin
      }));
      res.json({ streams });
    });

    // Serve viewer app from built files
    const viewerPath = path.resolve(__dirname, '../../viewer/dist');
    app.use(express.static(viewerPath));

    // Catch-all route to serve index.html for client-side routing
    app.get('*', (req, res) => {
      res.sendFile(path.join(viewerPath, 'index.html'));
    });

    server.listen(this.port, '0.0.0.0', () => {
      console.log(`🚀 LocalCast server running on port ${this.port}`);
      console.log(`📺 Viewer URL: http://localhost:${this.port}`);
      this.mdnsService.start();
    });
  }

  private handleMessage(ws: WebSocket, message: SignalingMessage) {
    switch (message.type) {
      case 'offer':
        this.handleOffer(ws, message);
        break;
      case 'answer':
        this.handleAnswer(ws, message);
        break;
      case 'ice-candidate':
        this.handleIceCandidate(ws, message);
        break;
      case 'join':
        this.handleViewerJoin(ws, message);
        break;
      case 'leave':
        this.handleViewerLeave(ws, message);
        break;
    }
  }

  private handleOffer(ws: WebSocket, message: SignalingMessage) {
    const { streamId, viewerId, data } = message;

    // Check if this is stream creation (from presenter) or WebRTC offer (to viewer)
    if (data.config) {
      // This is the presenter creating a stream
      const config = data.config as StreamConfig;
      const pin = data.pin;

      const session: StreamSession = {
        config,
        presenter: ws,
        viewers: new Map(),
        pin
      };

      this.streams.set(streamId, session);
      console.log(`📡 Stream created: ${config.presenterName} (${streamId})`);

      // Send confirmation to presenter
      this.send(ws, {
        type: 'offer',
        streamId,
        data: { success: true }
      });
    } else if (viewerId && data.sdp) {
      // This is a WebRTC offer from presenter to viewer
      const session = this.streams.get(streamId);
      if (!session) return;

      const viewer = session.viewers.get(viewerId);
      if (viewer) {
        this.send(viewer.ws, {
          type: 'offer',
          streamId,
          data: { sdp: data.sdp }
        });
      }
    }
  }

  private handleViewerJoin(ws: WebSocket, message: SignalingMessage) {
    const { streamId, viewerId, pin } = message;
    const session = this.streams.get(streamId);

    if (!session) {
      this.send(ws, {
        type: 'join',
        streamId,
        data: { error: 'Stream not found' }
      });
      return;
    }

    // Check PIN if required
    if (session.pin && session.pin !== pin) {
      this.send(ws, {
        type: 'join',
        streamId,
        data: { error: 'Invalid PIN' }
      });
      return;
    }

    const viewerInfo: ViewerInfo = {
      id: viewerId!,
      joinedAt: Date.now(),
      userAgent: message.data?.userAgent || 'unknown'
    };

    session.viewers.set(viewerId!, { ws, info: viewerInfo });
    session.config.viewerCount = session.viewers.size;

    console.log(`👀 Viewer joined stream ${streamId}: ${viewerId} (total: ${session.viewers.size})`);

    // Notify viewer
    this.send(ws, {
      type: 'join',
      streamId,
      data: { success: true, config: session.config }
    });

    // Notify presenter that a viewer joined (so it can create peer connection)
    this.send(session.presenter, {
      type: 'join',
      streamId,
      viewerId,
      data: { viewerInfo }
    });

    // Notify presenter about viewer count
    this.send(session.presenter, {
      type: 'viewer-count',
      streamId,
      data: { count: session.viewers.size }
    });
  }

  private handleAnswer(ws: WebSocket, message: SignalingMessage) {
    const { streamId, viewerId, data } = message;
    const session = this.streams.get(streamId);

    if (!session) return;

    // Forward answer from viewer to presenter
    const viewer = session.viewers.get(viewerId!);
    if (viewer) {
      this.send(session.presenter, {
        type: 'answer',
        streamId,
        viewerId,
        data
      });
    }
  }

  private handleIceCandidate(ws: WebSocket, message: SignalingMessage) {
    const { streamId, viewerId, data } = message;
    const session = this.streams.get(streamId);

    if (!session) return;

    // Check if this is from presenter or viewer
    if (ws === session.presenter) {
      // Forward to specific viewer
      const viewer = session.viewers.get(viewerId!);
      if (viewer) {
        this.send(viewer.ws, {
          type: 'ice-candidate',
          streamId,
          data
        });
      }
    } else {
      // Forward from viewer to presenter
      this.send(session.presenter, {
        type: 'ice-candidate',
        streamId,
        viewerId,
        data
      });
    }
  }

  private handleViewerLeave(ws: WebSocket, message: SignalingMessage) {
    const { streamId, viewerId } = message;
    const session = this.streams.get(streamId);

    if (!session) return;

    session.viewers.delete(viewerId!);
    session.config.viewerCount = session.viewers.size;

    console.log(`👋 Viewer left stream ${streamId}: ${viewerId}`);

    // Notify presenter
    this.send(session.presenter, {
      type: 'viewer-count',
      streamId,
      data: { count: session.viewers.size }
    });
  }

  private handleDisconnect(ws: WebSocket) {
    // Check if this was a presenter
    for (const [streamId, session] of this.streams.entries()) {
      if (session.presenter === ws) {
        console.log(`❌ Stream ended: ${streamId}`);

        // Notify all viewers
        session.viewers.forEach(viewer => {
          this.send(viewer.ws, {
            type: 'leave',
            streamId,
            data: { reason: 'presenter-disconnected' }
          });
          viewer.ws.close();
        });

        this.streams.delete(streamId);
        return;
      }

      // Check if this was a viewer
      for (const [viewerId, viewer] of session.viewers.entries()) {
        if (viewer.ws === ws) {
          session.viewers.delete(viewerId);
          session.config.viewerCount = session.viewers.size;

          this.send(session.presenter, {
            type: 'viewer-count',
            streamId,
            data: { count: session.viewers.size }
          });
          return;
        }
      }
    }
  }

  private send(ws: WebSocket, message: SignalingMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  stop() {
    this.mdnsService.stop();
    server.close();
  }
}

// Start server
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;
const signalingServer = new SignalingServer(PORT);
signalingServer.start();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  signalingServer.stop();
  process.exit(0);
});
