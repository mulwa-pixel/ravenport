#!/usr/bin/env bash
set -e
echo "Pushing complete RAVENPORT (Phases 1-7 + PSP + Logistics + Live Sync) to GitHub..."
git init
git branch -M main
git remote add origin https://github.com/mulwa-pixel/ravenport.git 2>/dev/null || git remote set-url origin https://github.com/mulwa-pixel/ravenport.git
git add .
git commit -m "feat(ravenport): complete blueprint v1.0 phases 1-7 with psp, logistics, and live supabase sync"
git push -u origin main
