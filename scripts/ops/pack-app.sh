#!/usr/bin/env bash
# Packs one or more apps' release tarballs (PLAN-V2 §4.5: one tarball per app; TASKS.md 24.4.a,
# 25.6.a). Reached as `pack.sh --app …` (pack.sh with no option still prints the provisioning
# script, as helios-staging.md uses it); runnable on its own too:
#
#   bash scripts/ops/pack.sh --app gallery [--build] [--out DIR] [--name NAME]
#   bash scripts/ops/pack.sh --app shop --app gallery       # one tarball, a subdir per app
#
# Each app is engine/apps/<app> (web: today's two-site app, what release.yml ships; shop; gallery).
# Its subdir, <app>/, is what .github/scripts/assemble-artifact.sh assembles — the standalone
# server at engine/apps/<app>/server.js with its .next/static, public/ and sharp's native binaries —
# plus three files for the operator:
#
#   <app>/RELEASE.txt    the app, commit, build id, start command, database and the CMS migrations
#                        bundled in the build (applied by the first /api/health with RUN_MIGRATIONS=1,
#                        DEPLOYMENT.md §4) — each checked present in the server's chunks
#   <app>/env.template   the names its shared/.env needs (scripts/ops/env/<app>.env), no values
#   <app>/ecosystem.config.cjs.example   its pm2 entry, as lib/runtime.sh writes today's
#
# The tarball is <out>/<name>.tar.gz with a .sha256 beside it; <name> defaults to release.yml's,
# production-<UTC stamp>-<short sha>, so `--app web` packs the same layout release.yml publishes.
# A tree with uncommitted changes is named …-dirty. Nothing here reads a database or contacts a host.
#
# --build runs the app's production build first, with no database variables (CONVENTIONS.md §12).
# Build on Linux for Helios: a Windows build packs win32 sharp binaries that cannot load there.
set -euo pipefail

OPS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$OPS_DIR/../.." && pwd)"

usage() {
  cat >&2 <<'EOF'
usage: pack.sh --app web|shop|gallery [--app …] [--build] [--out DIR] [--name NAME] [--keep-stage]
  --app         an app to pack (repeatable: one tarball, one subdir per app)
  --build       run the app's production build first (no DATABASE_URL, no PAYLOAD_SECRET)
  --out         where the tarball and its .sha256 go (default: ./release)
  --name        the tarball's name (default: production-<UTC stamp>-<short sha>[-dirty])
  --keep-stage  leave the assembled tree in <out>/<name>.stage for inspection
EOF
  exit 2
}

APPS=() BUILD=0 OUT="$REPO/release" NAME='' KEEP=0
while [ "$#" -gt 0 ]; do
  case "$1" in
    --app)
      [ "$#" -ge 2 ] || usage
      case "$2" in web | shop | gallery) APPS+=("$2") ;; *) echo "pack.sh: --app is web, shop or gallery (got '$2')" >&2 && usage ;; esac
      shift 2
      ;;
    --build) BUILD=1 && shift ;;
    --out) [ "$#" -ge 2 ] || usage && OUT="$2" && shift 2 ;;
    --name) [ "$#" -ge 2 ] || usage && NAME="$2" && shift 2 ;;
    --keep-stage) KEEP=1 && shift ;;
    -h | --help) usage ;;
    *) echo "pack.sh: unknown option '$1'" >&2 && usage ;;
  esac
done
[ "${#APPS[@]}" -gt 0 ] || usage
[[ "$NAME" =~ ^[A-Za-z0-9._-]*$ ]] || { echo "pack.sh: --name is letters, digits, '.', '_' and '-'" >&2 && exit 2; }

cd "$REPO"
sha="$(git rev-parse --short=7 HEAD 2>/dev/null || printf 'unknown')"
dirty=''
if [ -n "$(git status --porcelain -- engine scripts/ops package.json pnpm-lock.yaml 2>/dev/null)" ]; then
  dirty='-dirty'
  echo "pack.sh: WARNING: the tree has uncommitted changes; packed as $sha$dirty" >&2
fi
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
NAME="${NAME:-production-$stamp-$sha$dirty}"
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
stage="$OUT/$NAME.stage"
rm -rf "$stage"
mkdir -p "$stage"

# What each app is: its workspace package, its CMS package (whose migrations it bundles), the
# database a host gives it (DEPLOYMENT.md §2; PLAN-V2 §4.5).
pkg_of() { case "$1" in web) echo @engine/web ;; *) echo "@engine/$1" ;; esac; }
cms_of() { case "$1" in web) echo cms ;; shop) echo cms-shop ;; gallery) echo cms-gallery ;; esac; }
db_of() { case "$1" in web) echo indies_db ;; shop) echo indies_shop ;; gallery) echo indies_gallery ;; esac; }

# The migrations the CMS's index bundles, by name, in order.
migrations_of() {
  sed -nE "s/^[[:space:]]*name: '([0-9]{8}_[0-9]{6}_[a-z0-9_]+)',?$/\1/p" \
    "engine/packages/$(cms_of "$1")/src/migrations/index.ts"
}

ecosystem_example() {
  local app="$1"
  cat <<JS
// pm2 entry for engine/apps/$app — an EXAMPLE: on Helios, helios-provision.sh writes the site
// user's ~/ecosystem.config.cjs (lib/runtime.sh) and that file is the one pm2 runs. Replace
// <site-user> (the pm2 name must equal it: the deploy agent reloads by that name) and <port>.
module.exports = {
  apps: [
    {
      name: '<site-user>',
      cwd: '/home/<site-user>/current',
      script: '/home/<site-user>/current/engine/apps/$app/server.js',
      exec_mode: 'fork',
      instances: 1,
      node_args:
        '--dns-result-order=ipv4first --max-old-space-size=1024 --env-file=/home/<site-user>/shared/.env',
      env: { HOSTNAME: 'localhost', PORT: '<port>', MALLOC_ARENA_MAX: '2' },
      max_memory_restart: '1536M',
      kill_timeout: 10000,
      exp_backoff_restart_delay: 200,
      time: true,
    },
  ],
}
JS
}

pack_app() {
  local app="$1" dir="engine/apps/$1" work="$OUT/$NAME.work-$1" tree migration missing=0
  if [ "$BUILD" = 1 ]; then
    echo "pack.sh: building $app (no database variables)" >&2
    env -u DATABASE_URL -u PAYLOAD_SECRET PGHOST=127.0.0.1 PGPORT=1 NEXT_TELEMETRY_DISABLED=1 \
      pnpm --filter "$(pkg_of "$app")" build >&2
  fi
  [ -f "$dir/.next/BUILD_ID" ] || {
    echo "pack.sh: $dir has no production build (.next/BUILD_ID): run with --build, or build it first" >&2
    return 1
  }
  # assemble-artifact.sh empties its out-dir, so each app assembles in a work dir of its own.
  bash .github/scripts/assemble-artifact.sh "$work" "$app" >&2
  mv "$work/$app" "$stage/$app"
  rm -rf "$work"
  tree="$stage/$app"

  # The CMS's own migrations, each present in the server's chunks: Payload applies them on boot.
  for migration in $(migrations_of "$app"); do
    grep -rqlF "$migration" "$tree/$dir/.next/server" || {
      echo "pack.sh: migration $migration ($(cms_of "$app")) is not in $app's server build" >&2
      missing=1
    }
  done
  [ "$missing" = 0 ] || return 1
  [ -n "$(migrations_of "$app")" ] || { echo "pack.sh: no migrations found for $app" >&2 && return 1; }

  cp "$OPS_DIR/env/$app.env" "$tree/env.template"
  ecosystem_example "$app" >"$tree/ecosystem.config.cjs.example"
  {
    echo "app          $app ($(pkg_of "$app"), engine/apps/$app)"
    echo "commit       $(git rev-parse HEAD 2>/dev/null || echo unknown)$dirty"
    echo "build id     $(cat "$dir/.next/BUILD_ID")"
    echo "packed       $stamp"
    echo "entry        engine/apps/$app/server.js"
    echo "start        cd <current> && HOSTNAME=localhost PORT=<port> MALLOC_ARENA_MAX=2 node"
    echo "             --dns-result-order=ipv4first --max-old-space-size=1024"
    echo "             --env-file=<shared>/.env engine/apps/$app/server.js   (pm2: ecosystem.config.cjs.example)"
    echo "database     $(db_of "$app") (DATABASE_URL); its CMS is @engine/$(cms_of "$app")"
    echo "migrations   bundled; the first /api/health with RUN_MIGRATIONS=1 applies the pending ones:"
    migrations_of "$app" | sed 's/^/             /'
    echo "env          env.template (names only; values live in the host's shared/.env)"
    echo "health       GET http://127.0.0.1:<port>/api/health with Host: <canonical host> -> 200"
  } >"$tree/RELEASE.txt"
  echo "pack.sh: $app packed ($(du -sh "$tree" | cut -f1), $(migrations_of "$app" | wc -l | tr -d ' ') migration(s))" >&2
}

for app in "${APPS[@]}"; do
  [ -d "$stage/$app" ] && { echo "pack.sh: --app $app given twice" >&2 && exit 2; }
  pack_app "$app"
done

tar -czf "$OUT/$NAME.tar.gz" -C "$stage" "${APPS[@]}"
(cd "$OUT" && sha256sum "$NAME.tar.gz" >"$NAME.sha256" && sha256sum -c "$NAME.sha256" >&2)
[ "$KEEP" = 1 ] || rm -rf "$stage"
echo "pack.sh: $OUT/$NAME.tar.gz ($(du -h "$OUT/$NAME.tar.gz" | cut -f1)): ${APPS[*]}" >&2
echo "$OUT/$NAME.tar.gz"
