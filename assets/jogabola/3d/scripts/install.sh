#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

usage() { printf '%s\n' 'Uso: scripts/install.sh [--blender] [--browser]'; }
install_blender=false
install_browser=false
for option in "$@"; do
  case "$option" in
    --blender) install_blender=true ;;
    --browser) install_browser=true ;;
    --help) usage; exit 0 ;;
    *) usage; exit 2 ;;
  esac
done
for binary in python3 node pnpm; do
  command -v "$binary" >/dev/null || { printf 'Instala %s primeiro.\n' "$binary" >&2; exit 1; }
done
python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' || { printf 'Usa Python 3.11 ou superior.\n' >&2; exit 1; }
node -e 'process.exit(+process.versions.node.split(".")[0] < 24 ? 1 : 0)' || { printf 'Usa Node 24 ou superior.\n' >&2; exit 1; }

if "$install_blender" && ! command -v blender >/dev/null && [ ! -x /Applications/Blender.app/Contents/MacOS/Blender ] && [ ! -x .tools/Blender.app/Contents/MacOS/Blender ]; then
  [ "$(uname -s)" = Darwin ] || { printf 'A instalação automática do Blender requer macOS.\n' >&2; exit 1; }
  case "$(uname -m)" in
    arm64) arch=arm64 ;;
    x86_64) arch=x64 ;;
    *) printf 'Arquitetura sem instalador Blender nesta bancada.\n' >&2; exit 1 ;;
  esac
  version=4.5.17
  origin=https://download.blender.org/release/Blender4.5
  dmg="blender-$version-macos-$arch.dmg"
  temporary=$(mktemp -d)
  cleanup() {
    if [ -d "$temporary/mount/Blender.app" ]; then
      hdiutil detach "$temporary/mount" >/dev/null || return
    fi
    rm -rf "$temporary"
  }
  trap cleanup EXIT
  curl -fsSL --retry 2 "$origin/$dmg" -o "$temporary/$dmg"
  curl -fsSL --retry 2 "$origin/blender-$version.sha256" -o "$temporary/SHA256"
  (cd "$temporary" && awk -v file="$dmg" '$2 == file { print }' SHA256 | shasum -a 256 -c)
  hdiutil attach -nobrowse -readonly -mountpoint "$temporary/mount" "$temporary/$dmg" >/dev/null
  mkdir -p .tools
  ditto "$temporary/mount/Blender.app" .tools/Blender.app
fi

pnpm install --frozen-lockfile
if "$install_browser"; then pnpm exec playwright install chromium; fi
python3 -m factory doctor
