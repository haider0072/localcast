# Simple Start Guide for LocalCast

## Quick Start (Easiest Way)

Just run this single command from the project root:

```bash
./start.sh
```

This will:
1. Start the signaling server on port 3000
2. Launch the presenter Electron app
3. Automatically clean up when you close the app

## How to Use

### 1. Start Sharing
- Click **"Start Sharing"** button in the app
- (Optional) Enter your name
- (Optional) Set a 4-digit PIN for security
- Select which screen or window to share
- Click **"Start Stream"**

### 2. Share with Viewers
The app will display:
- **Viewer URL**: Copy and send to anyone on your local network
- **QR Code**: People can scan with their phones

Example URL: `http://192.168.1.100:3000?stream=abc123xyz`

### 3. View the Stream
Viewers simply:
- Open the URL in any browser (Chrome, Safari, Firefox, etc.)
- Enter PIN if you set one
- Watch your screen in real-time!

## Troubleshooting

### White Screen Issue
If you see a white screen, make sure:
1. The signaling server is running (port 3000)
2. You've built the app: `npm run build --workspace=@localcast/presenter`

### Can't Connect
- Ensure all devices are on the same WiFi/network
- Check firewall isn't blocking port 3000
- Try disabling VPN if active

### Port Already in Use
If port 3000 is busy, edit `start.sh` and change `PORT=3000` to another port like `PORT=3001`

## Manual Start (Advanced)

If you prefer manual control:

**Terminal 1 - Server:**
```bash
PORT=3000 npm run dev:server
```

**Terminal 2 - Presenter:**
```bash
npm start --workspace=@localcast/presenter
```

## System Requirements

- Node.js 18+
- macOS, Windows, or Linux
- Same WiFi network for all devices
- Modern browser for viewers (Chrome 90+, Firefox 88+, Safari 14+)

## Features

- ⚡ **Sub-50ms latency** on local networks
- 🔒 **No internet required** - completely offline
- 🎯 **Zero setup for viewers** - just open a browser
- 🔐 **PIN protection** - optional security
- 📱 **Cross-platform** - works on any device with a browser
