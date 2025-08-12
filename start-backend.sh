#!/bin/bash

# Start Backend Server Script
# This script starts the backend server and displays its IP addresses

echo "🚀 Starting backend server..."

# Get IP addresses
ip_addresses=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}')

echo "📡 Available IP addresses:"
echo "$ip_addresses"

# Suggest using these IPs in the frontend .env file
echo ""
echo "💡 Make sure your pathfinding-map/.env file contains one of these IP addresses:"
echo "EXPO_PUBLIC_BACKEND_URL=http://<YOUR_IP>:3000"
echo ""
echo "🔍 Current EXPO_PUBLIC_BACKEND_URL in pathfinding-map/.env:"
if [ -f "pathfinding-map/.env" ]; then
  grep "EXPO_PUBLIC_BACKEND_URL" pathfinding-map/.env || echo "Not found!"
else
  echo "pathfinding-map/.env file not found!"
fi

echo ""
echo "🚀 Starting backend server..."
cd backend && npm start