# 🌐 Dynamic IP Management Guide

This guide explains how to automatically handle changing IP addresses in your React Native/Expo app.

## 🎯 Problem Solved

- **Issue**: IP addresses change frequently (WiFi networks, mobile hotspots, etc.)
- **Old way**: Manually edit `.env` file every time IP changes
- **New way**: Automatic IP detection and dynamic connection management

## 🚀 Quick Start

### Option 1: Automatic IP Detection (Recommended)

```bash
# Start everything with automatic IP detection
./start-all.sh

# Or start just the frontend with IP detection
./start-expo.sh

# Or manually update IP and start later
node update-ip.js
```

### Option 2: Manual IP Setting

```bash
# See available IP addresses
node update-ip-manual.js

# Set specific IP address
node update-ip-manual.js 192.168.1.100
```

## 🔧 How It Works

### 1. Automatic IP Detection (`update-ip.js`)

- Scans all network interfaces
- Tests which IP has a running backend server
- Automatically updates `pathfinding-map/.env`
- Falls back to first available IP if no backend found

### 2. Dynamic Configuration (`dynamicConfig.js`)

- Frontend automatically discovers backend URL
- Tests multiple IP candidates
- Caches working connections
- Handles connection failures gracefully

### 3. Connection Manager (`connectionManager.js`)

- Monitors connection health
- Automatically reconnects on failures
- Provides connection status
- Handles network switching

## 📁 Files Added/Modified

### New Files:

- `update-ip.js` - Automatic IP detection script
- `update-ip-manual.js` - Manual IP setting script
- `pathfinding-map/src/utils/dynamicConfig.js` - Dynamic backend discovery
- `pathfinding-map/src/utils/connectionManager.js` - Connection management
- `IP_MANAGEMENT_GUIDE.md` - This guide

### Modified Files:

- `pathfinding-map/src/services/apiService.js` - Uses dynamic configuration
- `start-expo.sh` - Includes automatic IP detection
- `start-all.sh` - Includes automatic IP detection

## 🎮 Usage Examples

### Starting Your App

```bash
# Start everything (backend + frontend) with auto IP detection
./start-all.sh

# Start just frontend with auto IP detection
./start-expo.sh

# Start backend only
node start-backend-fixed.js
```

### Managing IP Addresses

```bash
# Auto-detect and update IP
node update-ip.js

# See available IPs
node update-ip-manual.js

# Set specific IP
node update-ip-manual.js 192.168.1.100

# Test current backend connection
node test-backend-connection.js
```

### In Your React Native Code

```javascript
import connectionManager from "./utils/connectionManager";

// Initialize connection
await connectionManager.initialize();

// Check connection status
const status = connectionManager.getStatus();
console.log("Connected:", status.isConnected);
console.log("Backend URL:", status.currentBackendURL);

// Force reconnection if needed
await connectionManager.forceReconnect();
```

## 🔍 Troubleshooting

### Backend Not Found

```bash
# Check if backend is running
curl http://localhost:3000/health

# Start backend if not running
node start-backend-fixed.js

# Then update IP
node update-ip.js
```

### Wrong IP Detected

```bash
# See all available IPs
node update-ip-manual.js

# Set the correct one manually
node update-ip-manual.js YOUR_CORRECT_IP
```

### Connection Issues

```bash
# Test current connection
node test-backend-connection.js

# Clear cache and rediscover
# (This happens automatically in the app)
```

## 🌟 Benefits

1. **No More Manual IP Updates**: Scripts handle it automatically
2. **Works Across Networks**: Automatically adapts to new WiFi networks
3. **Graceful Fallbacks**: Falls back to offline mode if no backend found
4. **Developer Friendly**: Clear logging and error messages
5. **Production Ready**: Handles production URLs automatically

## 🔄 Network Switching Flow

1. **App starts** → Dynamic config discovers backend URL
2. **Network changes** → Connection manager detects failure
3. **Auto-reconnect** → Clears cache and rediscovers new IP
4. **Fallback** → Uses offline mode if no backend available
5. **Recovery** → Automatically reconnects when backend available

## 📱 Device Testing

### Same Machine (Simulator)

- Uses `localhost:3000` automatically
- No IP configuration needed

### Physical Device

- Automatically detects and uses your machine's IP
- Works across different WiFi networks
- Updates automatically when IP changes

## 🎯 Next Steps

1. **Start your app**: `./start-all.sh`
2. **Test on device**: Scan QR code with Expo Go
3. **Switch networks**: App will automatically adapt
4. **Monitor logs**: Check console for connection status

Your app now handles IP changes automatically! 🎉
