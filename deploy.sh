#!/usr/bin/env bash

# Exit immediately if a command exits with a non-zero status
set -e

echo "=================================================="
echo "    MarkItDown Studio Cloud Deployer"
echo "=================================================="

# Check if we are running in the project directory
if [ ! -f "docker-compose.yml" ]; then
    echo "Error: docker-compose.yml not found. Please run this script from the project root."
    exit 1
fi

echo "--> [1/4] Pulling latest changes from Git repository..."
# Pull latest changes (assuming git remote is configured on production server)
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    git pull origin main || echo "Warning: git pull failed. Proceeding with current files..."
else
    echo "Not a git repository, skipping pull."
fi

echo "--> [2/4] Building Docker containers (FastAPI API and Nginx proxy)..."
# Build containers with docker-compose
docker compose build --pull

echo "--> [3/4] Starting application services in detached mode..."
# Start services, recreating containers if configurations changed
docker compose up -d

echo "--> [4/4] Cleaning up unused Docker resources to free disk space..."
# Remove dangling images, networks, and caches to keep the host system clean
docker system prune -f --volumes

echo "=================================================="
echo "    Deployment Complete!"
echo "    API is running internally on port 8000"
echo "    Proxy is running publicly on port 80"
echo "    Check status with: docker compose ps"
echo "=================================================="
