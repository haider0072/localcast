#!/bin/bash

# LocalCast Simple Startup Script
# This script starts the signaling server and presenter app

echo "🚀 Starting LocalCast..."
echo ""

# Check if server is already running on port 3000
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️  Port 3000 is already in use. Stopping existing process..."
    kill $(lsof -t -i:3000) 2>/dev/null
    sleep 1
fi

# Start the signaling server in the background
echo "📡 Starting signaling server on port 3000..."
PORT=3000 npm run dev:server &
SERVER_PID=$!

# Wait for server to start
sleep 3

# Check if server started successfully
if ! lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null ; then
    echo "❌ Failed to start server. Please check for errors."
    exit 1
fi

echo "✅ Server started successfully"
echo ""
echo "🎬 Starting presenter app..."
npm start --workspace=@localcast/presenter

# Cleanup when presenter app closes
echo ""
echo "🛑 Shutting down server..."
kill $SERVER_PID 2>/dev/null
echo "👋 LocalCast stopped"
