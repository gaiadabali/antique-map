#!/usr/bin/env bash
# "See the original" with the gallery UP (TASKS.md 25.4.c; phase 25's **Done when**): serves both
# built apps side by side — the gallery's on GALLERY_PORT, the shop's on E2E_PORT with its
# GALLERY_ORIGIN pointed at it — and runs the shop's originals spec in its `up` state: a product
# made from an antique links the gallery's work page, on the gallery's origin, and that page
# answers 200. shop-serve.yml runs the same spec with the gallery down.
#
#   originals-up.sh <shop-release-dir> <gallery-release-dir>
#
#   release dirs  each an assembled subdir (assemble-artifact.sh, or a `pack.sh --app` tarball
#                 unpacked): …/shop holds engine/apps/shop/server.js, …/gallery the gallery's
#
# The databases are made first, seeded, by the caller: `indies_shop_<DB_SUFFIX>` with the shop's
# e2e seed (`shop-e2e-db.sh seed`: two products made from originals, M.0232 and M.9999) and
# `indies_gallery_<DB_SUFFIX>` with `pnpm db:fresh --app gallery` and `pnpm data:seed --app
# gallery` (which publishes M.0232). PGHOST, PGPORT, POSTGRES_USER, PGPASSWORD and DB_SUFFIX as
# for start-server.sh; E2E_PORT defaults to 4300, GALLERY_PORT to 4880.
#
# Node must resolve shop.localhost and gallery.localhost to loopback — the shop server's fetch of
# the gallery and the spec's staff API both do. CI maps them in /etc/hosts. Where that is not
# possible (Windows: its resolver does not, and the hosts file needs admin), NODE_PRELOAD names a
# CommonJS file to preload with --require into the servers and the test run, one that answers
# `*.localhost` with 127.0.0.1 from dns.lookup. Both servers are stopped on exit.
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: originals-up.sh <shop-release-dir> <gallery-release-dir>" >&2
  exit 2
fi
shop_release="$1" gallery_release="$2"
: "${DB_SUFFIX:?DB_SUFFIX names the two databases}"
E2E_PORT="${E2E_PORT:-4300}"
GALLERY_PORT="${GALLERY_PORT:-4880}"
export SERVERS_DIR="${SERVERS_DIR:-${RUNNER_TEMP:-/tmp}/servers}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
gallery_origin="http://gallery.localhost:$GALLERY_PORT"
# The starter: start-server.sh, or a stand-in with its arguments (a Windows workstation needs one
# that puts back the pnpm links a copy flattens: docs/ops/per-app-staging.md, "Windows only").
start_server="${START_SERVER:-$here/start-server.sh}"

preload=()
if [ -n "${NODE_PRELOAD:-}" ]; then
  test -f "$NODE_PRELOAD" || { echo "NODE_PRELOAD: no file $NODE_PRELOAD" >&2 && exit 2; }
  preload=("NODE_OPTIONS=--require=$NODE_PRELOAD")
  export NODE_OPTIONS="--require=$NODE_PRELOAD${NODE_OPTIONS:+ $NODE_OPTIONS}"
fi

# Stops what start-server.sh started: its pid, and on Windows whatever still listens on the port
# (the pid is the shell's; node runs under it as a native process).
stop() {
  local name="$1" port="$2" pid
  pid="$(cat "$SERVERS_DIR/$name.pid" 2>/dev/null || true)"
  [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
  if command -v taskkill >/dev/null 2>&1; then
    for pid in $(netstat -ano | awk -v p=":$port" '$2 ~ p"$" && $4 == "LISTENING" { print $5 }' | sort -u); do
      taskkill //F //PID "$pid" >/dev/null 2>&1 || true
    done
  fi
}
trap 'stop shop-up "$E2E_PORT"; stop gallery-up "$GALLERY_PORT"' EXIT

secret() { node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"; }
revalidate="$(secret)" cron="$(secret)"
if [ "${GITHUB_ACTIONS:-}" = "true" ]; then echo "::add-mask::$revalidate" && echo "::add-mask::$cron"; fi

SERVER_APP=gallery SERVER_MEDIA_DIR="$repo/engine/packages/cms-gallery/media" \
  bash "$start_server" gallery-up "$gallery_release" "$GALLERY_PORT" \
  "indies_gallery_$DB_SUFFIX" "REVALIDATE_SECRET=$revalidate" "CRON_SECRET=$cron" \
  "SHOP_ORIGIN=http://shop.localhost:$E2E_PORT" "${preload[@]}"

SERVER_APP=shop SERVER_MEDIA_DIR="$repo/engine/packages/cms-shop/media" \
  bash "$start_server" shop-up "$shop_release" "$E2E_PORT" \
  "indies_shop_$DB_SUFFIX" "REVALIDATE_SECRET=$revalidate" "CRON_SECRET=$cron" \
  "GALLERY_ORIGIN=$gallery_origin" MIDTRANS_MODE=simulate "${preload[@]}"

cd "$repo"
E2E_GALLERY=up E2E_GALLERY_ORIGIN="$gallery_origin" E2E_PORT="$E2E_PORT" \
  pnpm test:e2e:shop tests/e2e/shop-app/originals.spec.ts
