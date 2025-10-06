import React, { useState, useEffect, useRef } from 'react';
import { SignalingMessage, DEFAULT_WEBRTC_CONFIG } from '@localcast/shared';

type ViewerState = 'connecting' | 'pin-required' | 'connected' | 'error';

export default function App() {
  const [state, setState] = useState<ViewerState>('connecting');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [streamInfo, setStreamInfo] = useState<any>(null);
  const [needsPlayClick, setNeedsPlayClick] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamIdRef = useRef<string>('');
  const viewerIdRef = useRef<string>('');

  useEffect(() => {
    // Get stream ID from URL
    const params = new URLSearchParams(window.location.search);
    const streamId = params.get('stream');

    if (!streamId) {
      setError('No stream ID provided');
      setState('error');
      return;
    }

    streamIdRef.current = streamId;
    viewerIdRef.current = generateId();

    connectToStream();

    return () => {
      cleanup();
    };
  }, []);

  const generateId = () => {
    return Math.random().toString(36).substring(2, 15);
  };

  const connectToStream = async (pinCode?: string) => {
    try {
      // Connect to signaling server
      const wsUrl = `ws://${window.location.host}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('Connected to signaling server');

        // Join stream
        send({
          type: 'join',
          streamId: streamIdRef.current,
          viewerId: viewerIdRef.current,
          pin: pinCode,
          data: {
            userAgent: navigator.userAgent
          }
        });
      };

      ws.onmessage = async (event) => {
        const message: SignalingMessage = JSON.parse(event.data);
        await handleSignalingMessage(message);
      };

      ws.onerror = (err) => {
        console.error('WebSocket error:', err);
        setError('Failed to connect to server');
        setState('error');
      };

      ws.onclose = () => {
        console.log('WebSocket closed');
        if (state === 'connected') {
          setError('Connection lost');
          setState('error');
        }
      };
    } catch (err: any) {
      console.error('Connection error:', err);
      setError(err.message);
      setState('error');
    }
  };

  const handleSignalingMessage = async (message: SignalingMessage) => {
    switch (message.type) {
      case 'join':
        if (message.data.error) {
          if (message.data.error === 'Invalid PIN') {
            setState('pin-required');
            setError('Invalid PIN');
          } else {
            setError(message.data.error);
            setState('error');
          }
        } else {
          setStreamInfo(message.data.config);
          await setupWebRTC();
        }
        break;

      case 'offer':
        if (pcRef.current && message.data.sdp) {
          console.log('Received offer:', message.data.sdp);
          await pcRef.current.setRemoteDescription(
            new RTCSessionDescription(message.data.sdp)
          );

          const answer = await pcRef.current.createAnswer();
          await pcRef.current.setLocalDescription(answer);

          send({
            type: 'answer',
            streamId: streamIdRef.current,
            viewerId: viewerIdRef.current,
            data: { sdp: answer }
          });
        }
        break;

      case 'ice-candidate':
        if (pcRef.current && message.data) {
          await pcRef.current.addIceCandidate(
            new RTCIceCandidate(message.data)
          );
        }
        break;

      case 'leave':
        setError('Stream ended');
        setState('error');
        cleanup();
        break;
    }
  };

  const setupWebRTC = async () => {
    try {
      const pc = new RTCPeerConnection(DEFAULT_WEBRTC_CONFIG);
      pcRef.current = pc;

      // Handle incoming stream
      pc.ontrack = (event) => {
        console.log('Received stream track:', event.streams[0]);
        console.log('Track details:', event.track);
        console.log('videoRef.current:', videoRef.current);
        if (videoRef.current) {
          videoRef.current.srcObject = event.streams[0];
          // Ensure video plays
          videoRef.current.play().catch(err => {
            console.error('Error playing video:', err);
            // If autoplay fails, show click-to-play button
            setNeedsPlayClick(true);
          });
          console.log('Setting state to connected');
          setState('connected');
        } else {
          console.error('ERROR: videoRef.current is null! Cannot set stream.');
        }
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          send({
            type: 'ice-candidate',
            streamId: streamIdRef.current,
            viewerId: viewerIdRef.current,
            data: event.candidate
          });
        }
      };

      // Monitor connection state
      pc.onconnectionstatechange = () => {
        console.log('Connection state:', pc.connectionState);
        if (pc.connectionState === 'connected') {
          console.log('WebRTC peer connected! Waiting for tracks...');
        }
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          setError('Connection lost');
          setState('error');
        }
      };

      console.log('WebRTC setup complete');
    } catch (err: any) {
      console.error('WebRTC setup error:', err);
      setError(err.message);
      setState('error');
    }
  };

  const send = (message: SignalingMessage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  };

  const cleanup = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setState('connecting');
    setError('');
    cleanup();
    connectToStream(pin);
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (!document.fullscreenElement) {
        videoRef.current.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    }
  };

  const handlePlayClick = () => {
    if (videoRef.current) {
      videoRef.current.play().then(() => {
        setNeedsPlayClick(false);
      }).catch(err => {
        console.error('Failed to play:', err);
      });
    }
  };

  return (
    <div className="viewer-app">
      {/* Video element always rendered but hidden until connected */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="stream-video"
        style={{ display: state === 'connected' ? 'block' : 'none' }}
      />

      {state === 'connecting' && (
        <div className="status-screen">
          <div className="spinner"></div>
          <h2>Connecting to stream...</h2>
        </div>
      )}

      {state === 'pin-required' && (
        <div className="status-screen">
          <div className="pin-form">
            <h2>PIN Required</h2>
            {error && <div className="error-message">{error}</div>}
            <form onSubmit={handlePinSubmit}>
              <input
                type="text"
                placeholder="Enter 4-digit PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                maxLength={4}
                className="pin-input"
                autoFocus
              />
              <button type="submit" className="submit-btn">
                Join Stream
              </button>
            </form>
          </div>
        </div>
      )}

      {state === 'connected' && (
        <div className="video-container">
          {needsPlayClick && (
            <div className="play-overlay" onClick={handlePlayClick}>
              <button className="play-button">▶ Click to Play</button>
            </div>
          )}
          <div className="controls">
            <button onClick={toggleFullscreen} className="control-btn">
              ⛶ Fullscreen
            </button>
            {streamInfo && (
              <div className="stream-label">
                {streamInfo.presenterName}
              </div>
            )}
          </div>
        </div>
      )}

      {state === 'error' && (
        <div className="status-screen">
          <div className="error-state">
            <div className="error-icon">⚠️</div>
            <h2>Connection Error</h2>
            <p>{error}</p>
            <button
              className="retry-btn"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
