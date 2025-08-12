#!/bin/bash

# Start Expo App Script with Auto IP Detection
# This script automatically detects and updates your IP address

echo "🚀 Preparing to start Expo development server..."

echo "🔍 Auto-detecting and updating IP address..."
node update-ip.js

if [ $? -ne 0 ]; then
  echo "❌ Failed to update IP address. Please check your network connection."
  exit 1
fi

echo ""
echo "💡 Make sure your backend is running with:"
echo "node start-backend-fixed.js"

echo ""
echo "🔍 Running validation checks..."

# Run validation checks
cd pathfinding-map

echo ""
echo "🔍 Checking Expo environment..."
node check-expo-env.js

echo ""
echo "🔍 Validating navigation setup..."
node validate-navigation.js

echo ""
echo "🔍 Validating Expo deployment configuration..."
node validate-expo-deployment.js

echo ""
echo "⚠️ Note: The OpenRouteService API key is not working (returns a 403 error)."
echo "The app will automatically fall back to offline mode for routing."
echo "To use online routing, get a new API key from https://openrouteservice.org/"
echo "and update it in pathfinding-map/.env"
echo ""
echo "🚀 Starting Expo development server..."
npx expo start