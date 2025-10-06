import React, { useState, useEffect, useRef } from 'react';
import { WebRTCClient } from './webrtc-client';
import { QualityPreset } from '@localcast/shared';

type StreamState = 'idle' | 'configuring' | 'streaming';

export default function App() {
  const [state, setState] = useState<StreamState>('idle');
  const [sources, setSources] = useState<any[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [presenterName, setPresenterName] = useState('');
  const [pin, setPin] = useState('');
  const [quality, setQuality] = useState<QualityPreset>('medium');
  const [streamInfo, setStreamInfo] = useState<any>(null);
  const [viewerCount, setViewerCount] = useState(0);
  const webrtcRef = useRef<WebRTCClient | null>(null);

  useEffect(() => {
    loadSources();

    // Handle viewer count updates
    window.electronAPI.onViewerCountUpdate((count) => {
      setViewerCount(count);
    });

    // Handle signaling messages from server
    window.electronAPI.onSignalingMessage(async (message) => {
      if (!webrtcRef.current) return;

      switch (message.type) {
        case 'join':
          // New viewer joining - create peer connection
          if (message.viewerId) {
            const offer = await webrtcRef.current.createPeerConnection(
              message.viewerId,
              message.streamId
            );

            // Send offer to viewer via signaling server
            window.electronAPI.sendSignaling({
              type: 'offer',
              streamId: message.streamId,
              viewerId: message.viewerId,
              data: { sdp: offer }
            });
          }
          break;

        case 'answer':
          // Handle WebRTC answer from viewer
          if (message.viewerId && message.data.sdp) {
            await webrtcRef.current.handleAnswer(message.viewerId, message.data.sdp);
          }
          break;

        case 'ice-candidate':
          // Handle ICE candidate from viewer
          if (message.viewerId && message.data) {
            await webrtcRef.current.handleIceCandidate(message.viewerId, message.data);
          }
          break;

        case 'leave':
          // Viewer left
          if (message.viewerId) {
            webrtcRef.current.removePeer(message.viewerId);
          }
          break;
      }
    });
  }, []);

  const loadSources = async () => {
    const sources = await window.electronAPI.getSources();
    setSources(sources);
  };

  const handleStartConfig = () => {
    setState('configuring');
  };

  const handleStartStream = async () => {
    if (!selectedSource) {
      alert('Please select a screen or window to share');
      return;
    }

    try {
      // Initialize WebRTC client with quality preset
      webrtcRef.current = new WebRTCClient((viewerId, candidate) => {
        // Send ICE candidates to viewer via signaling
        window.electronAPI.sendSignaling({
          type: 'ice-candidate',
          streamId: streamInfo?.streamId,
          viewerId,
          data: candidate
        });
      }, quality);

      // Start screen capture
      await webrtcRef.current.startCapture(selectedSource);

      // Start stream on signaling server
      const config = {
        sourceId: selectedSource,
        presenterName: presenterName || 'Anonymous',
        resolution: quality === 'ultra' || quality === 'ultra-pro' ? '4k' : quality === 'low' ? '720p' : '1080p',
        fps: quality === 'high' || quality === 'ultra-pro' ? 60 : 30,
        quality,
        pin: pin || undefined
      };

      const result = await window.electronAPI.startStream(config);

      if (result.success) {
        setStreamInfo(result);
        setState('streaming');
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      alert(`Failed to start stream: ${error.message}`);
      if (webrtcRef.current) {
        webrtcRef.current.stopCapture();
        webrtcRef.current = null;
      }
    }
  };

  const handleStopStream = async () => {
    // Stop WebRTC
    if (webrtcRef.current) {
      webrtcRef.current.stopCapture();
      webrtcRef.current = null;
    }

    // Stop signaling server connection
    await window.electronAPI.stopStream();

    setState('idle');
    setStreamInfo(null);
    setViewerCount(0);
    setSelectedSource('');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="app">
      <div className="header">
        <h1>LocalCast</h1>
        <p className="subtitle">Local Network Screen Sharing</p>
      </div>

      {state === 'idle' && (
        <div className="content">
          <div className="welcome">
            <div className="feature-list">
              <div className="feature">⚡ Lightning Fast</div>
              <div className="feature">🔒 No Internet Required</div>
              <div className="feature">🎯 Zero Latency</div>
            </div>
          </div>

          <button className="btn-primary" onClick={handleStartConfig}>
            Start Sharing
          </button>
        </div>
      )}

      {state === 'configuring' && (
        <div className="content">
          <div className="form-section">
            <label>Your Name (Optional)</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={presenterName}
              onChange={(e) => setPresenterName(e.target.value)}
              className="input"
            />
          </div>

          <div className="form-section">
            <label>PIN Protection (Optional)</label>
            <input
              type="text"
              placeholder="4-digit PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              maxLength={4}
              className="input"
            />
          </div>

          <div className="form-section">
            <label>Stream Quality</label>
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as QualityPreset)}
              className="input"
            >
              <option value="low">Low - 720p @ 30fps (3-5 Mbps)</option>
              <option value="medium">Medium - 1080p @ 30fps (5-10 Mbps)</option>
              <option value="high">High - 1080p @ 60fps (10-20 Mbps)</option>
              <option value="ultra">Ultra - 4K @ 30fps (20-40 Mbps)</option>
              <option value="ultra-pro">Ultra Pro - 4K @ 60fps (40-60 Mbps)</option>
            </select>
            <p className="help-text" style={{ marginTop: '8px', fontSize: '12px', color: '#888' }}>
              Higher quality requires more bandwidth and CPU
            </p>
          </div>

          <div className="form-section">
            <label>Select Screen or Window</label>
            <div className="sources-grid">
              {sources.map((source) => (
                <div
                  key={source.id}
                  className={`source-item ${selectedSource === source.id ? 'selected' : ''}`}
                  onClick={() => setSelectedSource(source.id)}
                >
                  <img src={source.thumbnail} alt={source.name} />
                  <span className="source-name">{source.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="button-group">
            <button className="btn-secondary" onClick={() => setState('idle')}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleStartStream}>
              Start Stream
            </button>
          </div>
        </div>
      )}

      {state === 'streaming' && streamInfo && (
        <div className="content">
          <div className="streaming-status">
            <div className="status-indicator">
              <span className="pulse"></span>
              <span>Live</span>
            </div>
            <div className="viewer-count">
              <span className="count">{viewerCount}</span>
              <span className="label">Viewers</span>
            </div>
          </div>

          <div className="stream-info">
            <div className="info-section">
              <label>Viewer URL</label>
              <div className="url-box">
                <code>{streamInfo.viewerUrl}</code>
                <button
                  className="btn-copy"
                  onClick={() => copyToClipboard(streamInfo.viewerUrl)}
                >
                  Copy
                </button>
              </div>
            </div>

            <div className="info-section">
              <label>Scan QR Code</label>
              <div className="qr-code">
                <img src={streamInfo.qrCode} alt="QR Code" />
              </div>
              <p className="help-text">
                Scan with your phone to view on mobile
              </p>
            </div>
          </div>

          <button className="btn-danger" onClick={handleStopStream}>
            Stop Sharing
          </button>
        </div>
      )}
    </div>
  );
}
