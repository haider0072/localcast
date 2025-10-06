#!/bin/bash

# LocalCast Development Startup Script

echo "🚀 Starting LocalCast Development Environment..."
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Build shared package
echo "🔨 Building shared types..."
npm run build -w @localcast/shared

echo ""
echo "✅ Starting services..."
echo ""
echo "📡 Server will run on: http://localhost:8080"
echo "🖥️  Presenter app will launch in Electron"
echo "👀 Viewer available at: http://localhost:8080"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Start all services in parallel
npm run dev:server &
SERVER_PID=$!

sleep 2

npm run dev:presenter &
PRESENTER_PID=$!

# Trap Ctrl+C and kill all processes
trap "echo ''; echo 'Stopping all services...'; kill $SERVER_PID $PRESENTER_PID 2>/dev/null; exit 0" INT

# Wait for any process to exit
wait
