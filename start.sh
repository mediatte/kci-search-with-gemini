#!/bin/bash

cloudflared tunnel --config ~/.cloudflared/config.yml run &
CLOUDFLARED_PID=$!

npm start &
NPM_PID=$!

cleanup() {
    echo "Stopping services..."
    kill $CLOUDFLARED_PID 2>/dev/null
    kill $NPM_PID 2>/dev/null
    exit
}

trap cleanup SIGINT SIGTERM

wait
