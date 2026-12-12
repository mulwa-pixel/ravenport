#!/usr/bin/env bash
set -e
echo "Pushing RAVENPORT to https://github.com/mulwa-pixel/ravenport ..."
git init
git branch -M main
git remote add origin https://github.com/mulwa-pixel/ravenport.git 2>/dev/null || git remote set-url origin https://github.com/mulwa-pixel/ravenport.git
git add .
git commit -m "feat(ravenport): master blueprint v1.0 + 30-entity schema + live supabase integration"
git push -u origin main
