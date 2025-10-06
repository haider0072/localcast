// Shared types across all packages

export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra' | 'ultra-pro';

export interface QualitySettings {
  width: number;
  height: number;
  frameRate: number;
  minBitrate: number; // kbps
  maxBitrate: number; // kbps
  startBitrate: number; // kbps
}

export const QUALITY_PRESETS: Record<QualityPreset, QualitySettings> = {
  'low': {
    width: 1280,
    height: 720,
    frameRate: 30,
    minBitrate: 3000,
    maxBitrate: 5000,
    startBitrate: 4000
  },
  'medium': {
    width: 1920,
    height: 1080,
    frameRate: 30,
    minBitrate: 5000,
    maxBitrate: 10000,
    startBitrate: 7000
  },
  'high': {
    width: 1920,
    height: 1080,
    frameRate: 60,
    minBitrate: 10000,
    maxBitrate: 20000,
    startBitrate: 15000
  },
  'ultra': {
    width: 3840,
    height: 2160,
    frameRate: 30,
    minBitrate: 20000,
    maxBitrate: 40000,
    startBitrate: 30000
  },
  'ultra-pro': {
    width: 3840,
    height: 2160,
    frameRate: 60,
    minBitrate: 40000,
    maxBitrate: 60000,
    startBitrate: 50000
  }
};

export interface StreamConfig {
  id: string;
  presenterName: string;
  resolution: '1080p' | '720p' | '4k';
  fps: 30 | 60;
  quality?: QualityPreset;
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
  rtcpMuxPolicy?: 'require';
  bundlePolicy?: 'max-bundle';
  iceCandidatePoolSize?: number;
}

export const DEFAULT_WEBRTC_CONFIG: WebRTCConfig = {
  iceServers: [
    // Optional STUN for NAT traversal (works on local network too)
    { urls: 'stun:stun.l.google.com:19302' }
  ],
  sdpSemantics: 'unified-plan',
  rtcpMuxPolicy: 'require',
  bundlePolicy: 'max-bundle',
  iceCandidatePoolSize: 10
};

export const DEFAULT_SERVER_PORT = 8080;
export const MDNS_SERVICE_TYPE = '_localcast._tcp.local';
