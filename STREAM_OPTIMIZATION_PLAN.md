# LocalCast Stream Optimization Plan

> **Note for Claude Code in future sessions:** This document tracks the stream quality and latency improvement plan. Update this document by striking through completed tasks using `~~task description~~` and adding implementation notes. Check git history to see what's been implemented.

## Current Status Analysis

### Baseline Performance (Before Optimization)
- **Latency**: ~200-300ms
- **Quality**: 1080p @ 30 FPS
- **Max Resolution**: 1920x1080
- **Frame Rate**: 30 FPS (capped)
- **Bitrate**: Uncontrolled (default WebRTC)
- **Codec**: Browser default (VP8/H.264)

### Issues Identified

#### 1. Video Constraints (`packages/presenter/src/renderer/webrtc-client.ts:11-37`)
- ❌ Capped at 30 FPS (line 24-25: `minFrameRate: 30, maxFrameRate: 30`)
- ❌ Max resolution 1920x1080 (line 20-23)
- ❌ No bitrate control
- ❌ Using deprecated `mandatory` constraints
- ❌ No hardware acceleration hints

#### 2. WebRTC Configuration (`packages/shared/src/types.ts:53-58`)
- ❌ No STUN servers (even for local network)
- ❌ Missing critical optimization flags
- ❌ No bandwidth/bitrate constraints
- ✅ Using unified-plan (correct)

#### 3. Missing Features
- ❌ No adaptive bitrate control
- ❌ No low-latency SDP modifications
- ❌ No buffer tuning
- ❌ No quality presets (Low/Medium/High/Ultra)
- ❌ No performance monitoring UI
- ❌ No codec preference configuration

---

## Implementation Plan

### Phase 1: Video Capture Optimization

**Goal**: Enable higher resolution and frame rates with modern constraints API

**Files to Modify**:
- `packages/presenter/src/renderer/webrtc-client.ts`
- `packages/shared/src/types.ts`
- `packages/presenter/src/renderer/App.tsx`

**Tasks**:
- [x] ~~Replace deprecated `mandatory` constraints with modern API~~ (Still using mandatory for Electron compatibility, added advanced constraints)
- [x] ~~Add 60 FPS support (increase `maxFrameRate` to 60)~~
- [x] ~~Add 4K resolution options (2560x1440, 3840x2160)~~
- [x] ~~Implement hardware acceleration hints~~ (Added googCpuOveruseDetection, googHighStartBitrate, googVeryHighBitrate)
- [x] ~~Create quality presets:~~
  - **Low**: 720p @ 30 FPS (3-5 Mbps)
  - **Medium**: 1080p @ 30 FPS (5-10 Mbps)
  - **High**: 1080p @ 60 FPS (10-20 Mbps)
  - **Ultra**: 4K @ 30 FPS (20-40 Mbps)
  - **Ultra Pro**: 4K @ 60 FPS (40-60 Mbps)
- [x] ~~Add quality preset selector in UI~~

**Expected Improvement**:
- Smooth 60 FPS capability
- 4K streaming support
- User-controlled quality

---

### Phase 2: WebRTC Configuration Optimization

**Goal**: Optimize peer connection settings for minimal latency

**Files to Modify**:
- `packages/shared/src/types.ts`
- `packages/presenter/src/renderer/webrtc-client.ts`
- `packages/viewer/src/App.tsx`

**Tasks**:
- [x] ~~Add local STUN server configuration (optional: stun:stun.l.google.com:19302)~~
- [ ] Add `iceTransportPolicy: 'all'` for speed
- [x] ~~Configure `rtcpMuxPolicy: 'require'`~~
- [x] ~~Add `bundlePolicy: 'max-bundle'`~~
- [ ] Enable aggressive ICE nomination
- [x] ~~Add `iceCandidatePoolSize: 10` for faster connection~~

**Configuration to Add**:
```typescript
export const OPTIMIZED_WEBRTC_CONFIG: WebRTCConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' } // Optional for NAT traversal
  ],
  sdpSemantics: 'unified-plan',
  rtcpMuxPolicy: 'require',
  bundlePolicy: 'max-bundle',
  iceCandidatePoolSize: 10
};
```

**Expected Improvement**:
- Faster peer connection establishment
- Better NAT traversal
- Reduced ICE gathering time

---

### Phase 3: Encoding & Bitrate Optimization

**Goal**: Implement adaptive bitrate and codec optimization

**Files to Modify**:
- `packages/presenter/src/renderer/webrtc-client.ts`
- `packages/shared/src/types.ts`

**Tasks**:
- [ ] Implement codec preference (VP9 → H.264 fallback)
- [x] ~~Add bitrate constraints per quality preset:~~
  - 720p30: 3-5 Mbps ✓
  - 1080p30: 5-10 Mbps ✓
  - 1080p60: 10-20 Mbps ✓
  - 4K30: 20-40 Mbps ✓
  - 4K60: 40-60 Mbps ✓
- [ ] Configure codec-specific parameters via `setCodecPreferences()`
- [x] ~~Add SDP manipulation for bitrate control~~ (Added b=AS and b=TIAS parameters)
- [x] ~~Enable hardware encoding hints~~ (Added via sender.setParameters with priority flags)

**Codec Configuration**:
```typescript
// Prefer VP9 with hardware acceleration, fallback to H.264
const codecPreferences = [
  'video/VP9',
  'video/H264',
  'video/VP8'
];
```

**Expected Improvement**:
- Sharp video quality at high bitrates
- Efficient hardware encoding
- Better compression with VP9

---

### Phase 4: Latency Reduction Techniques

**Goal**: Minimize end-to-end latency below 150ms

**Files to Modify**:
- `packages/presenter/src/renderer/webrtc-client.ts`
- `packages/viewer/src/App.tsx`
- `packages/server/src/index.ts`

**Tasks**:
- [ ] Reduce ICE gathering time with aggressive nomination
- [ ] Enable NACK (Negative Acknowledgment) for packet loss recovery
- [ ] Enable PLI (Picture Loss Indication) for keyframe requests
- [ ] Configure low-latency SDP modifications:
  - `x-google-min-bitrate`
  - `x-google-max-bitrate`
  - `x-google-start-bitrate`
- [ ] Implement jitter buffer tuning (target <100ms)
- [ ] Add `playoutDelayHint` for video element
- [ ] Reduce server relay overhead

**SDP Modifications**:
```typescript
// Add to SDP for low latency
a=fmtp:96 x-google-min-bitrate=5000;x-google-max-bitrate=20000;x-google-start-bitrate=10000
```

**Expected Improvement**:
- Latency reduced to 50-150ms
- Better packet loss handling
- Smoother playback

---

### Phase 5: UI Enhancements & Monitoring

**Goal**: Provide user control and performance visibility

**Files to Modify**:
- `packages/presenter/src/renderer/App.tsx`
- `packages/viewer/src/App.tsx`
- `packages/viewer/src/styles.css`
- `packages/presenter/src/renderer/styles.css`

**Tasks**:
- [ ] Add quality preset selector in presenter UI
- [ ] Show real-time stats overlay:
  - Current FPS
  - Bitrate (Mbps)
  - Latency (ms)
  - Packet loss (%)
  - Resolution
  - Codec in use
- [ ] Add connection quality indicator (Excellent/Good/Fair/Poor)
- [ ] Add performance warnings (CPU usage, dropped frames)
- [ ] Implement auto quality adjustment based on network
- [ ] Add "Stats for Nerds" detailed panel

**Stats to Display** (from `RTCPeerConnection.getStats()`):
```typescript
{
  fps: number;
  bitrate: number; // in Mbps
  latency: number; // in ms
  packetLoss: number; // percentage
  jitter: number; // in ms
  resolution: string; // e.g., "1920x1080"
  codec: string; // e.g., "VP9"
}
```

**Expected Improvement**:
- User visibility into performance
- Quality control
- Better debugging

---

## Implementation Order

### Recommended Sequence:
1. **Start with Phase 1** (Video Capture) - Biggest impact on quality
2. **Then Phase 3** (Encoding & Bitrate) - Complement Phase 1
3. **Then Phase 2** (WebRTC Config) - Reduce connection time
4. **Then Phase 4** (Latency Reduction) - Fine-tune performance
5. **Finally Phase 5** (UI) - Polish and monitoring

---

## Expected Results After Full Implementation

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| **Latency** | ~200-300ms | 50-150ms | 50-75% reduction |
| **Max FPS** | 30 | 60 | 100% increase |
| **Max Resolution** | 1080p | 4K | 4x pixels |
| **Bitrate Control** | None | 3-60 Mbps | Full control |
| **Quality Options** | 1 | 5 presets | User choice |
| **Codec** | Default | VP9/H.264 | Optimized |
| **User Visibility** | None | Full stats | Monitoring |

---

## Testing & Validation

After each phase:
1. Test on different network conditions
2. Monitor CPU/GPU usage
3. Measure actual latency with timestamps
4. Check frame drops in stats
5. Verify bitrate adherence
6. Test with multiple viewers

---

## Notes for Future Implementation

- Always test hardware acceleration availability before enabling
- Provide fallbacks for older browsers
- Monitor CPU usage and warn users if too high
- Consider adding adaptive bitrate based on viewer feedback
- Log performance metrics for debugging
- Add telemetry for optimization insights

---

## Git Workflow

When implementing each phase:
1. Create a feature branch: `git checkout -b feature/phase-N-description`
2. Implement changes
3. Test thoroughly
4. Commit with descriptive message
5. Update this document (strike through completed tasks)
6. Push and merge to main

---

## Implementation Progress

### ✅ Phase 1 Complete (2025-10-06)
- Implemented quality presets in `packages/shared/src/types.ts`
- Added quality selector UI in presenter app
- Updated WebRTC client to use quality settings
- Enabled 4K @ 60fps support
- Added hardware acceleration hints
- Implemented bitrate control via encoding parameters and SDP manipulation

### 🚧 Phase 2 In Progress
- Added STUN server configuration
- Implemented rtcpMuxPolicy, bundlePolicy, iceCandidatePoolSize
- Still needed: iceTransportPolicy, aggressive ICE nomination

### 📋 Phase 3 Partially Complete
- Bitrate constraints implemented
- SDP manipulation for bitrate control added
- Still needed: Codec preference configuration

---

**Last Updated**: 2025-10-06
**Status**: Phase 1 Complete, Phase 2/3 Partially Complete
