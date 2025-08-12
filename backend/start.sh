#!/bin/bash

echo "Starting backend server for pathfinding app..."

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

# Start MongoDB if not running
if ! pgrep -x "mongod" > /dev/null; then
  echo "Starting MongoDB..."
  # Try different MongoDB paths based on common installations
  if [ -f "/usr/local/etc/mongod.conf" ]; then
    mongod --config /usr/local/etc/mongod.conf --fork
  elif [ -f "/opt/homebrew/etc/mongod.conf" ]; then
    mongod --config /opt/homebrew/etc/mongod.conf --fork
  else
    echo "MongoDB configuration not found. Please start MongoDB manually."
  fi
  sleep 2
fi

# Start the backend server
echo "Starting backend server with JavaScript files..."
npm run dev