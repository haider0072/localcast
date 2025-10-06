#!/bin/bash

# LocalCast Production Build Script

echo "🏗️  Building LocalCast for Production..."
echo ""

# Clean previous builds
echo "🧹 Cleaning previous builds..."
rm -rf packages/*/dist
rm -rf packages/*/build
rm -rf packages/presenter/release

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build in order
echo ""
echo "1️⃣  Building shared types..."
npm run build -w @localcast/shared

echo ""
echo "2️⃣  Building signaling server..."
npm run build -w @localcast/server

echo ""
echo "3️⃣  Building viewer app..."
npm run build -w @localcast/viewer

echo ""
echo "4️⃣  Building presenter app..."
npm run build -w @localcast/presenter

echo ""
echo "5️⃣  Packaging presenter app..."
cd packages/presenter
npm run package
cd ../..

echo ""
echo "✅ Build complete!"
echo ""
echo "📦 Artifacts:"
echo "  - Server: packages/server/dist/"
echo "  - Viewer: packages/viewer/dist/"
echo "  - Presenter: packages/presenter/release/"
echo ""
