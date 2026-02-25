#!/bin/bash

echo "========================================"
echo "Starting News Intelligence System"
echo "========================================"
echo ""

echo "Checking Redis..."
if ! redis-cli ping > /dev/null 2>&1; then
    echo "[ERROR] Redis is not running!"
    echo "Please start Redis first: redis-server"
    exit 1
fi
echo "[OK] Redis is running"

echo ""
echo "Starting API Server and Worker..."
echo ""

# Start API server in background
npm run dev &
API_PID=$!

# Wait a bit for API to start
sleep 3

# Start worker in background
npm run worker:dev &
WORKER_PID=$!

echo ""
echo "========================================"
echo "System started successfully!"
echo "========================================"
echo ""
echo "API Server: http://localhost:3001"
echo "Health Check: http://localhost:3001/api/health"
echo ""
echo "API Server PID: $API_PID"
echo "Worker PID: $WORKER_PID"
echo ""
echo "Press Ctrl+C to stop all services..."

# Trap Ctrl+C and cleanup
trap "echo ''; echo 'Stopping services...'; kill $API_PID $WORKER_PID 2>/dev/null; echo 'All services stopped.'; exit" INT

# Wait for processes
wait
