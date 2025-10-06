# LocalCast Quick Start Guide 🚀

Get up and running with LocalCast in under 5 minutes!

## Option 1: One-Command Start (Recommended)

```bash
cd localcast
./scripts/start-dev.sh
```

This will automatically:
- Install dependencies
- Build shared types
- Start the signaling server
- Launch the presenter app

## Option 2: Manual Start

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Build Shared Types

```bash
npm run build -w @localcast/shared
```

### Step 3: Start the Server

In Terminal 1:
```bash
npm run dev:server
```

Wait for: `🚀 LocalCast server running on port 8080`

### Step 4: Start the Presenter App

In Terminal 2:
```bash
npm run dev:presenter
```

The Electron app will launch automatically.

## First Stream

1. Click **"Start Sharing"** in the presenter app
2. Enter your name (optional)
3. Select a screen or window to share
4. Click **"Start Stream"**
5. Copy the viewer URL and open it in any browser

## Testing on Mobile

1. Scan the QR code displayed in the presenter app
2. Your mobile browser will open the stream
3. Enjoy low-latency viewing!

## Common Issues

**"Cannot connect to server"**
- Make sure step 3 (server) is running first
- Check that port 8080 is not in use: `lsof -i :8080`

**"No sources found"**
- Grant screen recording permissions in System Preferences (macOS)
- Run as administrator (Windows)

**"Viewers can't connect"**
- Ensure all devices are on the same WiFi/LAN
- Check firewall isn't blocking port 8080
- Try accessing via IP: http://192.168.x.x:8080

## Next Steps

- Read the full [README.md](README.md)
- Check out [CONTRIBUTING.md](CONTRIBUTING.md)
- Build for production: `./scripts/build-all.sh`

## Need Help?

- Check the troubleshooting section in README.md
- Open an issue on GitHub
- Review the logs in the terminal

Happy streaming! 🎉
