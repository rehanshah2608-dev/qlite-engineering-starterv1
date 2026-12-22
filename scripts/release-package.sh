#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VERSION="${QLITE_RELEASE_VERSION:-0.6.0-dev}"
if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+([.-][A-Za-z0-9.-]+)?$ ]]; then
  echo "Invalid QLITE_RELEASE_VERSION: $VERSION" >&2
  exit 2
fi

command -v tar >/dev/null 2>&1 || { echo "tar is required" >&2; exit 1; }
command -v sha256sum >/dev/null 2>&1 || { echo "sha256sum is required" >&2; exit 1; }

printf '\nRunning release smoke checks before packaging...\n'
bash scripts/release-smoke.sh

mkdir -p dist

ARCHIVE="dist/qlite-${VERSION}-source.tar.gz"
CHECKSUM="${ARCHIVE}.sha256"
PACKAGE_DIR="qlite-${VERSION}"

rm -f "$ARCHIVE" "$CHECKSUM"

STAGE="$(mktemp -d "$ROOT/dist/.qlite-package.XXXXXX")"
trap 'rm -rf "$STAGE"' EXIT

mkdir -p "$STAGE/$PACKAGE_DIR"

printf '\nPreparing stable source archive...\n'

tar -cf - \
  --exclude='./.git' \
  --exclude='./node_modules' \
  --exclude='./dist' \
  --exclude='./Binding' \
  --exclude='./qlite-engineering-starter' \
  --exclude='*/node_modules' \
  --exclude='*/.git' \
  -C "$ROOT" . | tar -xf - -C "$STAGE/$PACKAGE_DIR"

tar -czf "$ARCHIVE" -C "$STAGE" "$PACKAGE_DIR"

sha256sum "$ARCHIVE" > "$CHECKSUM"

printf '\nRelease source archive created:\n  %s\n  %s\n' "$ARCHIVE" "$CHECKSUM"
printf '\nVerify with:\n  cd %s && sha256sum -c %s\n' "$ROOT" "$CHECKSUM"
