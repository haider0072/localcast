# LocalCast 🚀

**Ultra-fast local network screen sharing with zero internet dependency**

LocalCast enables instant, high-quality screen sharing over your local network without requiring an internet connection. Perfect for corporate environments, secure facilities, or anywhere you need reliable, low-latency screen sharing.

## ✨ Key Features

- **⚡ Lightning Fast**: Sub-50ms latency on local networks
- **🔒 No Internet Required**: Works completely offline
- **🎯 Zero Setup for Viewers**: Just open a browser, no downloads needed
- **🔐 PIN Protection**: Optional security for your streams
- **📱 Cross-Platform**: Presenter apps for Windows, macOS, Linux; viewers on any device with a browser
- **🎨 Beautiful UI**: Modern, intuitive interface for both presenters and viewers
- **📡 Auto-Discovery**: mDNS broadcasting for easy stream discovery

## 🏗️ Architecture

```
┌──────────────────┐
│  Presenter App   │  (Electron - Windows/macOS/Linux)
│  Screen Capture  │
└────────┬─────────┘
         │
    WebRTC P2P
         │
┌────────┴─────────┐
│ Signaling Server │  (Node.js + WebSocket)
│   mDNS Service   │
└────────┬─────────┘
         │
    ┌────┴────┬────────┬────────┐
    │         │        │        │
┌───▼───┐ ┌──▼───┐ ┌──▼───┐ ┌──▼───┐
│Viewer │ │Viewer│ │Viewer│ │Viewer│  (Browser - Any Device)
└───────┘ └──────┘ └──────┘ └──────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- For development: Git

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd localcast

# Install dependencies
npm install

# Build shared types
npm run build -w @localcast/shared
```

### Running in Development

**Terminal 1 - Start the signaling server:**
```bash
npm run dev:server
```

**Terminal 2 - Start the presenter app:**
```bash
npm run dev:presenter
```

**Terminal 3 - Start the viewer app (optional for development):**
```bash
npm run dev:viewer
```

### Building for Production

```bash
# Build all packages
npm run build

# Build presenter app only
npm run build:presenter

# Package presenter app for distribution
cd packages/presenter
npm run package
```

## 📖 Usage Guide

### For Presenters

1. **Launch LocalCast** on your computer
2. **Click "Start Sharing"**
3. **Configure your stream:**
   - Enter your name (optional)
   - Set a PIN for security (optional)
   - Select the screen or window to share
4. **Click "Start Stream"**
5. **Share the URL or QR code** with viewers

### For Viewers

1. **Open the viewer URL** in any modern browser
2. **Enter PIN** if required
3. **Watch the stream** in real-time
4. **Click fullscreen** for immersive viewing

## 🎯 Use Cases

### Corporate/Enterprise
- Cable-free conference room presentations
- IT-restricted environments
- Internal training sessions
- Secure internal communications

### Government/Defense
- Classified/airgapped network presentations
- SCIF (Sensitive Compartmented Information Facility) compatible
- No cloud dependency for security compliance

### Industrial/Manufacturing
- Factory floor training
- Local-only network environments
- Areas with poor internet connectivity

### Education
- Classroom presentations without internet
- Campus network screen sharing
- Student project demos

## 🔧 Technical Details

### Technology Stack

- **Presenter App**: Electron, React, TypeScript
- **Viewer App**: React, TypeScript, Vite
- **Signaling Server**: Node.js, Express, WebSocket (ws)
- **Screen Sharing**: WebRTC, desktopCapturer API
- **Discovery**: Bonjour/mDNS
- **Styling**: Modern CSS with gradients and animations

### Network Requirements

- **LAN Connection**: All devices must be on the same local network
- **Firewall**: Port 8080 (default) must be accessible
- **Bandwidth**: 10-50 Mbps for 1080p streaming (local network)
- **No Internet**: System works completely offline

### Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Android)

## 📦 Project Structure

```
localcast/
├── packages/
│   ├── shared/          # Shared TypeScript types
│   │   └── src/
│   │       ├── types.ts
│   │       └── index.ts
│   ├── server/          # Signaling server
│   │   └── src/
│   │       ├── index.ts
│   │       └── mdns.ts
│   ├── presenter/       # Desktop presenter app
│   │   └── src/
│   │       ├── main/    # Electron main process
│   │       └── renderer/ # React UI
│   └── viewer/          # Web viewer app
│       └── src/
│           ├── App.tsx
│           └── styles.css
├── package.json
└── README.md
```

## 🔐 Security Features

- **PIN Protection**: 4-digit PIN for stream access
- **Local Network Only**: No data leaves your network
- **No Cloud Storage**: Everything stays on your devices
- **WebRTC Encryption**: Built-in DTLS encryption
- **No Account Required**: Zero user data collection

## 🛠️ Configuration

### Server Port

Default port is 8080. To change:

```bash
PORT=9000 npm run dev:server
```

### Stream Quality

Edit presenter configuration:
- **1080p @ 30fps**: Default, balanced quality
- **720p @ 30fps**: Lower bandwidth
- **4K @ 60fps**: Maximum quality (requires strong network)

## 🐛 Troubleshooting

### "Cannot connect to server"
- Ensure server is running on port 8080
- Check firewall settings
- Verify devices are on same network

### "High latency or stuttering"
- Reduce stream quality to 720p
- Check network congestion
- Use wired Ethernet instead of WiFi

### "Stream not found"
- Verify correct stream ID in URL
- Ensure presenter hasn't stopped streaming
- Check server logs for errors

### "mDNS not working"
- Some enterprise networks block mDNS
- Use direct IP connection as fallback
- Check router configuration

## 🚧 Roadmap

- [ ] Screen annotation tools
- [ ] Multi-presenter support
- [ ] Session recording (local storage)
- [ ] Mobile presenter apps
- [ ] Smart TV viewer apps
- [ ] WebRTC mesh networking
- [ ] Automatic reconnection
- [ ] Bandwidth adaptation

## 📄 License

MIT License - See LICENSE file for details

## 🤝 Contributing

Contributions welcome! Please read CONTRIBUTING.md for guidelines.

## 💬 Support

- **Issues**: GitHub Issues
- **Discussions**: GitHub Discussions
- **Email**: support@localcast.dev (coming soon)

## 🙏 Acknowledgments

Built with:
- Electron
- React
- WebRTC
- Node.js
- TypeScript
- Vite

---

**Made with ❤️ for seamless local screen sharing**
