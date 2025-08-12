#!/bin/bash

# Start All Script with Auto IP Detection
# This script starts both the backend server and Expo development server

echo "🚀 Starting both backend server and Expo development server..."

# Auto-detect and update IP address first
echo "🔍 Auto-detecting and updating IP address..."
node update-ip.js

if [ $? -ne 0 ]; then
  echo "❌ Failed to update IP address. Continuing anyway..."
fi

# Start the backend server in the background
echo "🚀 Starting backend server..."
node start-backend-fixed.js &
BACKEND_PID=$!

# Wait for the backend server to start
echo "⏳ Waiting for backend server to start..."
sleep 5

# Test the backend connection
echo "🔍 Testing backend connection..."
curl -s http://localhost:3000/health > /dev/null
if [ $? -eq 0 ]; then
  echo "✅ Backend server is running!"
else
  echo "❌ Backend server is not responding. Please check the logs."
  kill $BACKEND_PID
  exit 1
fi

# Start the Expo development server
echo "🚀 Starting Expo development server..."
./start-expo.sh

# When the Expo server exits, also kill the backend server
kill $BACKEND_PID