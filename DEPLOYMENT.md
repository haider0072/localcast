# LocalCast Deployment Guide

This guide covers deploying LocalCast in production environments.

## Production Build

### Build Everything

```bash
./scripts/build-all.sh
```

This creates:
- **Server**: `packages/server/dist/`
- **Viewer**: `packages/viewer/dist/`
- **Presenter**: `packages/presenter/release/` (installers for all platforms)

## Deployment Options

### Option 1: All-in-One Package (Recommended)

For corporate/enterprise deployment, bundle everything together.

#### 1. Build all components

```bash
./scripts/build-all.sh
```

#### 2. Create deployment package

```bash
mkdir localcast-deployment
cp -r packages/server/dist localcast-deployment/server
cp -r packages/viewer/dist localcast-deployment/viewer
cp packages/presenter/release/* localcast-deployment/installers/
```

#### 3. Add production server script

Create `localcast-deployment/start-server.sh`:

```bash
#!/bin/bash
cd server
PORT=8080 NODE_ENV=production node index.js
```

#### 4. Distribution

Distribute the entire `localcast-deployment` folder to users.

### Option 2: Separate Deployment

Deploy server and viewer on a central machine, distribute presenter app to users.

#### Server + Viewer Deployment

**Using Docker:**

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy server
COPY packages/server/dist ./server
COPY packages/server/package.json ./server/

# Copy viewer
COPY packages/viewer/dist ./viewer

# Install production dependencies
WORKDIR /app/server
RUN npm install --production

# Serve viewer from server
RUN ln -s /app/viewer /app/server/public

EXPOSE 8080

CMD ["node", "index.js"]
```

Build and run:
```bash
docker build -t localcast-server .
docker run -d -p 8080:8080 --name localcast localcast-server
```

**Without Docker:**

```bash
# On your server machine
cd packages/server
npm install --production
ln -s ../viewer/dist public
PORT=8080 NODE_ENV=production node dist/index.js
```

#### Presenter Distribution

Distribute installers from `packages/presenter/release/`:
- **macOS**: `.dmg` file
- **Windows**: `.exe` installer
- **Linux**: `.AppImage` or `.deb` file

### Option 3: Self-Hosted Infrastructure

For airgapped/secure environments.

1. **Build on secure network**:
   ```bash
   # On development machine
   ./scripts/build-all.sh
   ```

2. **Transfer to secure network**:
   - Copy entire build to USB/secure transfer
   - Transfer to target network

3. **Deploy on internal servers**:
   - Run server on internal network
   - Distribute presenter app via internal software distribution
   - Access viewer via internal URLs

## Configuration

### Environment Variables

Create `.env` file in server directory:

```bash
PORT=8080
HOST=0.0.0.0
ENABLE_MDNS=true
MAX_VIEWERS=0
NODE_ENV=production
```

### Firewall Configuration

Open these ports:
- **TCP 8080**: HTTP/WebSocket (configurable)
- **UDP 5353**: mDNS (if using auto-discovery)

### Network Requirements

- **Same subnet**: All devices must be on same local network
- **Static IP recommended**: Assign static IP to server for consistent URLs
- **DNS optional**: Use internal DNS to map friendly name (e.g., `localcast.company.local`)

## Platform-Specific Instructions

### macOS

**Presenter App Installation:**
1. Open `.dmg` file
2. Drag LocalCast to Applications
3. First launch: Right-click → Open (bypass Gatekeeper)
4. Grant Screen Recording permissions in System Preferences

**Server Setup:**
```bash
# Create launch daemon for auto-start
sudo nano /Library/LaunchDaemons/com.localcast.server.plist
```

### Windows

**Presenter App Installation:**
1. Run `.exe` installer
2. Follow wizard
3. Grant Windows Firewall permissions

**Server Setup:**
```powershell
# Install as Windows Service
npm install -g node-windows
node install-windows-service.js
```

### Linux

**Presenter App Installation:**
```bash
chmod +x LocalCast.AppImage
./LocalCast.AppImage
```

**Server Setup (systemd):**
```bash
sudo nano /etc/systemd/system/localcast.service
```

```ini
[Unit]
Description=LocalCast Server
After=network.target

[Service]
Type=simple
User=localcast
WorkingDirectory=/opt/localcast/server
ExecStart=/usr/bin/node index.js
Restart=always
Environment=PORT=8080
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable localcast
sudo systemctl start localcast
```

## Monitoring & Maintenance

### Health Checks

```bash
# Check server status
curl http://localhost:8080/health

# Expected response:
{"status":"ok","streams":0}
```

### Logs

**Server logs:**
```bash
# Standard output
journalctl -u localcast -f  # Linux systemd

# Application logs
tail -f /var/log/localcast.log
```

### Updates

1. Build new version
2. Stop server
3. Replace server files
4. Restart server
5. Distribute new presenter installers

## Security Best Practices

1. **Network Isolation**: Deploy on isolated VLAN if handling sensitive data
2. **PIN Protection**: Encourage users to use PINs for sensitive presentations
3. **TLS Optional**: Add nginx reverse proxy for HTTPS (not required for LAN-only)
4. **Regular Updates**: Keep Node.js and dependencies updated
5. **Access Control**: Use firewall rules to restrict server access
6. **Audit Logs**: Monitor server logs for unusual activity

## Troubleshooting Production Issues

### Server won't start
- Check port 8080 isn't in use: `lsof -i :8080` or `netstat -an | grep 8080`
- Verify Node.js version: `node --version` (need 18+)
- Check file permissions on dist folder

### High latency
- Verify wired connections where possible
- Check network congestion with `iperf3`
- Monitor CPU usage on server
- Reduce stream quality to 720p

### mDNS not working
- Verify UDP 5353 not blocked
- Check if mDNS/Bonjour service is running
- Fall back to manual IP entry

### Viewer can't connect
- Verify firewall rules
- Check server is accessible: `telnet <server-ip> 8080`
- Ensure same subnet: Check IP ranges match (e.g., 192.168.1.x)

## Performance Tuning

### Server Optimization

```javascript
// Increase WebSocket limits
server.on('connection', (ws) => {
  ws._socket.setNoDelay(true);
  ws._socket.setKeepAlive(true, 30000);
});
```

### Network Optimization

- Use Gigabit Ethernet for server
- Enable QoS for WebRTC traffic (UDP priority)
- Disable WiFi power saving on devices
- Use 5GHz WiFi band if wireless

## Scaling

LocalCast is designed for LAN use. For larger deployments:

- **Multiple servers**: Run servers on different subnets
- **Load balancing**: Not applicable (P2P architecture)
- **Geographic distribution**: Deploy per building/floor
- **Concurrent streams**: Limited by network bandwidth, not server

## Backup & Recovery

**Configuration backup:**
```bash
# Backup environment config
cp /opt/localcast/.env /backup/localcast-config-$(date +%Y%m%d).env
```

**Disaster recovery:**
- Keep installer files in version-controlled storage
- Document custom configurations
- Maintain deployment runbook

## Support & Maintenance

- **Update schedule**: Monthly security updates recommended
- **Monitoring**: Set up uptime monitoring (e.g., Pingdom, UptimeRobot)
- **Backup contacts**: Maintain list of internal IT contacts
- **Documentation**: Keep internal wiki with deployment details

---

For additional help, see [README.md](README.md) or open a GitHub issue.
