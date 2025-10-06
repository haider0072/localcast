import { QualitySettings, QUALITY_PRESETS, QualityPreset } from '@localcast/shared';

export class WebRTCClient {
  private stream: MediaStream | null = null;
  private peers: Map<string, RTCPeerConnection> = new Map();
  private streamId: string = '';
  private onIceCandidate: (viewerId: string, candidate: RTCIceCandidate) => void;
  private qualitySettings: QualitySettings;

  constructor(
    onIceCandidate: (viewerId: string, candidate: RTCIceCandidate) => void,
    quality: QualityPreset = 'medium'
  ) {
    this.onIceCandidate = onIceCandidate;
    this.qualitySettings = QUALITY_PRESETS[quality];
  }

  async startCapture(sourceId: string): Promise<MediaStream> {
    try {
      const { width, height, frameRate } = this.qualitySettings;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          // @ts-ignore - Electron specific constraints
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: sourceId,
            minWidth: width,
            maxWidth: width,
            minHeight: height,
            maxHeight: height,
            minFrameRate: frameRate,
            maxFrameRate: frameRate,
            // Hardware acceleration hints within mandatory
            googCpuOveruseDetection: true,
            googHighStartBitrate: true,
            googVeryHighBitrate: true
          }
        }
      });

      this.stream = stream;
      console.log(`Screen capture started: ${width}x${height}@${frameRate}fps`);
      return stream;
    } catch (error) {
      console.error('Failed to start screen capture:', error);
      throw error;
    }
  }

  async createPeerConnection(viewerId: string, streamId: string): Promise<RTCSessionDescriptionInit> {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
      ],
      sdpSemantics: 'unified-plan',
      rtcpMuxPolicy: 'require',
      bundlePolicy: 'max-bundle',
      iceCandidatePoolSize: 10
    });

    // Add stream tracks to peer connection
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        if (this.stream) {
          const sender = pc.addTrack(track, this.stream);

          // Apply encoding parameters for bitrate control
          const params = sender.getParameters();
          if (!params.encodings) {
            params.encodings = [{}];
          }

          // Set bitrate limits based on quality preset
          params.encodings[0].maxBitrate = this.qualitySettings.maxBitrate * 1000; // Convert to bps
          params.encodings[0].minBitrate = this.qualitySettings.minBitrate * 1000;

          // Priority: high for better quality
          params.encodings[0].priority = 'high';
          params.encodings[0].networkPriority = 'high';

          sender.setParameters(params).catch(err =>
            console.warn('Failed to set encoding parameters:', err)
          );
        }
      });
    }

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.onIceCandidate(viewerId, event.candidate);
      }
    };

    // Monitor connection state
    pc.onconnectionstatechange = () => {
      console.log(`Peer ${viewerId} connection state:`, pc.connectionState);

      if (pc.connectionState === 'connected') {
        console.log(`✅ Viewer ${viewerId} connected`);
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        console.log(`❌ Viewer ${viewerId} disconnected`);
        this.removePeer(viewerId);
      }
    };

    // Store peer connection
    this.peers.set(viewerId, pc);

    // Create and set offer
    const offer = await pc.createOffer();

    // Manipulate SDP for low latency and bitrate control
    if (offer.sdp) {
      offer.sdp = this.optimizeSDP(offer.sdp);
    }

    await pc.setLocalDescription(offer);

    // Return plain object to ensure proper serialization
    return {
      type: offer.type,
      sdp: offer.sdp
    };
  }

  private optimizeSDP(sdp: string): string {
    const { minBitrate, maxBitrate, startBitrate } = this.qualitySettings;

    // Add Google-specific bitrate parameters for better control
    let modifiedSDP = sdp;

    // Find video media section and add bitrate params
    const lines = sdp.split('\r\n');
    const videoIndex = lines.findIndex(line => line.startsWith('m=video'));

    if (videoIndex !== -1) {
      // Add bitrate params after the video line
      const bitrateParams = [
        `b=AS:${maxBitrate}`,
        `b=TIAS:${maxBitrate * 1000}`
      ];

      lines.splice(videoIndex + 1, 0, ...bitrateParams);
      modifiedSDP = lines.join('\r\n');
    }

    return modifiedSDP;
  }

  async handleAnswer(viewerId: string, answer: RTCSessionDescriptionInit) {
    const peer = this.peers.get(viewerId);
    if (peer) {
      await peer.setRemoteDescription(new RTCSessionDescription(answer));
      console.log(`Set remote description for viewer ${viewerId}`);
    }
  }

  async handleIceCandidate(viewerId: string, candidate: RTCIceCandidateInit) {
    const peer = this.peers.get(viewerId);
    if (peer) {
      await peer.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  removePeer(viewerId: string) {
    const peer = this.peers.get(viewerId);
    if (peer) {
      peer.close();
      this.peers.delete(viewerId);
    }
  }

  stopCapture() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    // Close all peer connections
    this.peers.forEach(peer => {
      peer.close();
    });
    this.peers.clear();

    console.log('Screen capture stopped');
  }

  getActivePeers(): number {
    return this.peers.size;
  }
}
