// Shared types across all packages

export interface StreamConfig {
  id: string;
  presenterName: string;
  resolution: '1080p' | '720p' | '4k';
  fps: 30 | 60;
  hasPin: boolean;
  viewerCount: number;
  createdAt: number;
}

export interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate' | 'join' | 'leave' | 'viewer-count';
  streamId: string;
  viewerId?: string;
  data?: any;
  pin?: string;
}

export interface PresenterInfo {
  id: string;
  name: string;
  host: string;
  port: number;
  mdnsName: string;
}

export interface ViewerInfo {
  id: string;
  joinedAt: number;
  userAgent: string;
}

export interface ServerConfig {
  port: number;
  host: string;
  enableMDNS: boolean;
  maxViewers: number;
}

export interface RTCIceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface WebRTCConfig {
  iceServers: RTCIceServerConfig[];
  sdpSemantics: 'unified-plan';
}

export const DEFAULT_WEBRTC_CONFIG: WebRTCConfig = {
  iceServers: [
    // No STUN/TURN servers - pure local network
  ],
  sdpSemantics: 'unified-plan'
};

export const DEFAULT_SERVER_PORT = 8080;
export const MDNS_SERVICE_TYPE = '_localcast._tcp.local';
