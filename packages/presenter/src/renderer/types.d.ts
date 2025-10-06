export interface ElectronAPI {
  getSources: () => Promise<{
    id: string;
    name: string;
    thumbnail: string;
  }[]>;

  getDisplays: () => Promise<{
    id: number;
    bounds: { x: number; y: number; width: number; height: number };
    workArea: { x: number; y: number; width: number; height: number };
    scaleFactor: number;
    isPrimary: boolean;
  }[]>;

  startStream: (config: {
    sourceId: string;
    presenterName: string;
    resolution: '1080p' | '720p' | '4k';
    fps: 30 | 60;
    pin?: string;
    serverPort?: number;
  }) => Promise<{
    success: boolean;
    streamId?: string;
    viewerUrl?: string;
    qrCode?: string;
    serverUrl?: string;
    error?: string;
  }>;

  stopStream: () => Promise<{ success: boolean }>;

  getStreamStats: () => Promise<{
    streamId: string;
    viewerCount: number;
    config: any;
    serverUrl: string;
  } | null>;

  sendSignaling: (message: any) => Promise<void>;

  onViewerCountUpdate: (callback: (count: number) => void) => void;

  onSignalingMessage: (callback: (message: any) => void) => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
