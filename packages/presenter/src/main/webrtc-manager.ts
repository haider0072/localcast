import { EventEmitter } from 'events';
import { desktopCapturer } from 'electron';

export interface PeerConnection {
  pc: any;
  viewerId: string;
}

export class WebRTCManager extends EventEmitter {
  private stream: any = null;
  private peers: Map<string, PeerConnection> = new Map();
  private sourceId: string = '';

  async startCapture(sourceId: string): Promise<any> {
    this.sourceId = sourceId;

    // @ts-ignore - Electron WebRTC API
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        // @ts-ignore - Electron specific constraint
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
  }

  async createPeerConnection(viewerId: string, streamId: string): Promise<any> {
    // @ts-ignore - WebRTC API
    const pc = new RTCPeerConnection({
      iceServers: [] // Local network only
    });

    // Add stream tracks to peer connection
    if (this.stream) {
      // @ts-ignore
      this.stream.getTracks().forEach((track: any) => {
        if (this.stream) {
          pc.addTrack(track, this.stream);
        }
      });
    }

    // Handle ICE candidates
    // @ts-ignore
    pc.onicecandidate = (event: any) => {
      if (event.candidate) {
        this.emit('ice-candidate', {
          viewerId,
          streamId,
          candidate: event.candidate
        });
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
    this.peers.set(viewerId, { pc, viewerId });

    // Create and send offer
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    return pc;
  }

  async handleAnswer(viewerId: string, answer: any) {
    const peer = this.peers.get(viewerId);
    if (peer) {
      // @ts-ignore
      await peer.pc.setRemoteDescription(new RTCSessionDescription(answer));
      console.log(`Set remote description for viewer ${viewerId}`);
    }
  }

  async handleIceCandidate(viewerId: string, candidate: any) {
    const peer = this.peers.get(viewerId);
    if (peer) {
      // @ts-ignore
      await peer.pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  removePeer(viewerId: string) {
    const peer = this.peers.get(viewerId);
    if (peer) {
      peer.pc.close();
      this.peers.delete(viewerId);
      this.emit('peer-removed', viewerId);
    }
  }

  stopCapture() {
    if (this.stream) {
      // @ts-ignore
      this.stream.getTracks().forEach((track: any) => track.stop());
      this.stream = null;
    }

    // Close all peer connections
    this.peers.forEach(peer => {
      peer.pc.close();
    });
    this.peers.clear();

    console.log('Screen capture stopped');
  }

  getActivePeers(): number {
    return this.peers.size;
  }

  getStream(): any {
    return this.stream;
  }
}
