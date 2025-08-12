# 🗺️ Pathfinding Map Application

A comprehensive React Native application with Node.js backend for intelligent route planning and navigation using advanced pathfinding algorithms.

## 🏗️ Project Architecture

```
├── backend/                    # Node.js Express API server
│   ├── src/
│   │   ├── routes/            # API endpoints
│   │   ├── models/            # MongoDB data models
│   │   ├── utils/             # Pathfinding algorithms
│   │   └── config/            # Database configuration
│   └── .env                   # Backend environment variables
├── pathfinding-map/           # React Native Expo frontend
│   ├── src/
│   │   ├── screens/           # App screens
│   │   ├── services/          # API services
│   │   ├── utils/             # Utilities & dynamic config
│   │   └── components/        # Reusable components
│   └── .env                   # Frontend environment variables
└── scripts/                   # Automation scripts
```

## 🚀 Quick Start (Recommended)

### One-Command Setup

```bash
# Install dependencies, configure IPs, and start everything
./start-all.sh
```

This automatically:

- ✅ Detects your current IP address
- ✅ Updates both frontend and backend configurations
- ✅ Starts MongoDB connection
- ✅ Starts backend API server
- ✅ Starts Expo development server
- ✅ Provides QR code for device testing

## 🛠️ Manual Setup

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- MongoDB (local) or MongoDB Atlas (cloud)
- Expo CLI: `npm install -g @expo/cli`

### Backend Setup

1. **Install dependencies:**

   ```bash
   cd backend
   npm install
   ```

2. **Configure environment:**

   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI if needed
   ```

3. **Start backend server:**
   ```bash
   node start-backend-fixed.js
   ```

### Frontend Setup

1. **Install dependencies:**

   ```bash
   cd pathfinding-map
   npm install
   ```

2. **Configure environment:**

   ```bash
   cp .env.example .env
   # IP will be auto-detected when using start scripts
   ```

3. **Start Expo development server:**
   ```bash
   ./start-expo.sh
   ```

## 🌐 Dynamic IP Management System

### Automatic IP Detection

The app automatically handles changing IP addresses without manual intervention.

**Key Features:**

- 🔄 Auto-detects current network IP
- 🔧 Updates both frontend and backend configurations
- 🌍 Handles network switching (WiFi to mobile hotspot)
- 🔌 Dynamic backend discovery
- 📱 Seamless device testing

### Available Commands

```bash
# Automatic IP detection and update
node update-ip.js

# View available IP addresses
node update-ip-manual.js

# Set specific IP address
node update-ip-manual.js 192.168.1.100

# Test backend connectivity
node test-backend-connection.js
```

## 🎮 Usage & Development

### Starting the Application

**Option 1: Complete Setup (Recommended)**

```bash
./start-all.sh
```

**Option 2: Individual Components**

```bash
# Backend only
node start-backend-fixed.js

# Frontend only (with IP detection)
./start-expo.sh

# Update IP without starting
node update-ip.js
```

### Testing on Devices

**Physical Device:**

1. Ensure device is on same WiFi network
2. Run `./start-expo.sh` (auto-detects IP)
3. Scan QR code with Expo Go app

**Simulator:**

1. Uses `localhost` automatically
2. No IP configuration needed

## 🗄️ Database Configuration

### Local MongoDB (Default)

```bash
# Install MongoDB
brew install mongodb/brew/mongodb-community

# Start MongoDB service
brew services start mongodb/brew/mongodb-community
```

### MongoDB Atlas (Cloud Alternative)

1. Sign up at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create free cluster
3. Update `backend/.env`:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/pathfinding-map
   ```

## 🔌 API Endpoints

### Base URLs

- **Health Check:** `http://YOUR_IP:3000/health`
- **API Base:** `http://YOUR_IP:3000/api`

### Available Endpoints

**Routes Management:**

- `GET /api/routes/history` - Get route history
- `POST /api/routes/save` - Save new route
- `POST /api/routes/calculate` - Calculate optimal route

**User Preferences:**

- `GET /api/preferences/:userId` - Get user preferences
- `PUT /api/preferences/:userId` - Update preferences

**Trip Management:**

- `POST /api/trips` - Create new trip
- `GET /api/trips/user/:userId` - Get user trips
- `PUT /api/trips/:tripId/complete` - Complete trip
- `PUT /api/trips/:tripId/cancel` - Cancel trip

**User Management:**

- `GET /api/users` - Get all users
- `POST /api/users` - Create new user
- `GET /api/users/:id` - Get specific user

## 🧪 Testing

### Backend Tests

```bash
cd backend
npm test                    # Run all tests
npm run test:watch         # Watch mode
```

### Frontend Tests

```bash
cd pathfinding-map
npm test                    # Run all tests
npm run test:coverage      # With coverage report
```

### Connection Testing

```bash
# Test backend connectivity
node test-backend-connection.js

# Test API key functionality
node test-api-key.js
```

## 🎯 Key Features

### Pathfinding Algorithms

- **A\* Algorithm:** Optimal pathfinding with heuristics
- **Dijkstra's Algorithm:** Guaranteed shortest path
- **Dynamic Algorithm Selection:** Based on route complexity

### Smart Routing

- **Real-time Traffic Integration:** OpenRouteService API
- **Offline Mode:** Fallback when API unavailable
- **Multi-modal Routing:** Walking, driving, cycling options

### User Experience

- **Persistent Preferences:** User settings saved to database
- **Route History:** Previous routes stored and accessible
- **Trip Tracking:** Start, track, and complete journeys

### Developer Experience

- **Automatic IP Management:** No manual configuration
- **Hot Reloading:** Instant development feedback
- **Comprehensive Logging:** Detailed error tracking
- **Graceful Fallbacks:** Offline mode when backend unavailable

## 🔧 Troubleshooting

### Common Issues

**"Network request failed" errors:**

```bash
# 1. Update IP configuration
node update-ip.js

# 2. Start backend server
node start-backend-fixed.js

# 3. Test connection
node test-backend-connection.js
```

**Backend not starting:**

```bash
# Check MongoDB is running
brew services list | grep mongodb

# Start MongoDB if needed
brew services start mongodb/brew/mongodb-community
```

**IP address changes:**

```bash
# Automatic detection
node update-ip.js

# Manual setting
node update-ip-manual.js YOUR_NEW_IP
```

**CORS issues:**

- Backend automatically configures CORS for detected IPs
- Run `node update-ip.js` to update CORS configuration

### Debug Information

**Check current configuration:**

```bash
# View current IPs
node update-ip-manual.js

# View backend URL
cat pathfinding-map/.env | grep EXPO_PUBLIC_BACKEND_URL

# Test backend health
curl http://YOUR_IP:3000/health
```

## 🚀 Deployment

### Backend Deployment

- **Recommended:** Railway, Render, or Heroku
- **Environment:** Set production MongoDB URI
- **Port:** Configure PORT environment variable

### Frontend Deployment

```bash
cd pathfinding-map

# Build for production
eas build --platform all

# Submit to app stores
eas submit --platform ios
eas submit --platform android
```

## 📚 Additional Resources

- **IP Management Guide:** See `IP_MANAGEMENT_GUIDE.md`
- **API Documentation:** Available at `/api/health` endpoint
- **Feature Guide:** See `pathfinding-map/FEATURE_GUIDE.md`
- **Implementation Summary:** See `pathfinding-map/IMPLEMENTATION_SUMMARY.md`

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 📄 License

This project is licensed under the ISC License.

---

## 🎉 Getting Started Checklist

- [ ] Clone repository
- [ ] Run `./start-all.sh`
- [ ] Scan QR code with Expo Go
- [ ] Test route calculation
- [ ] Verify backend connectivity
- [ ] Explore pathfinding algorithms

**Need help?** Check the troubleshooting section or run `node test-backend-connection.js` for diagnostics.
