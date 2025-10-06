export class WebRTCClient {
  private stream: MediaStream | null = null;
  private peers: Map<string, RTCPeerConnection> = new Map();
  private streamId: string = '';
  private onIceCandidate: (viewerId: string, candidate: RTCIceCandidate) => void;

  constructor(onIceCandidate: (viewerId: string, candidate: RTCIceCandidate) => void) {
    this.onIceCandidate = onIceCandidate;
  }

  async startCapture(sourceId: string): Promise<MediaStream> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          // @ts-ignore - Electron specific constraints
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: sourceId,
            minWidth: 1280,
            maxWidth: 1920,
            minHeight: 720,
            maxHeight: 1080,
            minFrameRate: 30,
            maxFrameRate: 30
          }
        }
      });

      this.stream = stream;
      console.log('Screen capture started:', stream.id);
      return stream;
    } catch (error) {
      console.error('Failed to start screen capture:', error);
      throw error;
    }
  }

  async createPeerConnection(viewerId: string, streamId: string): Promise<RTCSessionDescriptionInit> {
    const pc = new RTCPeerConnection({
      iceServers: [] // Local network only
    });

    // Add stream tracks to peer connection
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        if (this.stream) {
          pc.addTrack(track, this.stream);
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
    await pc.setLocalDescription(offer);

    // Return plain object to ensure proper serialization
    return {
      type: offer.type,
      sdp: offer.sdp
    };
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
