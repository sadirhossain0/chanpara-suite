#!/bin/sh
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js LTS from https://nodejs.org first."; exit 1; }
while true; do node chanpara-server.js; echo "Stopped. Starting again in 10 seconds..."; sleep 10; done
