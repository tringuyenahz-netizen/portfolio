#!/usr/bin/env sh
set -e
cd "$(dirname "$0")"

if command -v python3 >/dev/null 2>&1; then
  exec python3 build_blog.py "$@"
elif command -v python >/dev/null 2>&1; then
  exec python build_blog.py "$@"
else
  echo "[LỖI] Máy chưa cài Python 3."
  exit 1
fi
