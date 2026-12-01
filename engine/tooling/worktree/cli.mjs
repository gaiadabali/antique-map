#!/usr/bin/env node
// Agent worktrees (TASKS.md 1.3, PARALLEL-TRACKS.md §3.1, CONVENTIONS.md §9).
//
//   pnpm worktree <phase> <lane> [--base <ref>] [--force]
//     Creates a sibling worktree of the main checkout on branch
//     feat/p<phase>-<lane> (reusing the branch if it exists), then writes its
//     .env.local. Re-running on an existing worktree only does the env step.
//
//   pnpm worktree:env <phase> <lane> [--force] [--out <dir>]
//     Writes .env.local in the worktree you are in (e.g. one the Agent tool
//     made with isolation: "worktree"). --out writes the same files under
//     <dir> instead (same layout), to look before writing.
//
// Two ports per worktree (PLAN-V2 §4.4, TASKS.md 24.2.a, 25.1): besides the root
// file, each app gets its own .env.local (app-env.mjs) — engine/apps/web (today's
// app) and engine/apps/gallery on the gallery's port, engine/apps/shop on the
// shop's — with its PORT, DATABASE_URL, hosts and generated dev secrets.
//
// .env.local gets PORT, DB_SUFFIX and — when it has none — a fresh development
// LINK_TOKEN_KEYS ring (link-keys.mjs, TASKS.md 3.3.b) and
// LOCAL_PRODUCTION_BUILD=1 (local-build.mjs, 3.5.g). An existing PORT or
// DB_SUFFIX with a different value is kept unless --force is passed; an existing
// ring or LOCAL_PRODUCTION_BUILD is always kept; nothing else is touched.
import { existsSync, mkdirSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

import { appEnvPlan, postgresEnv, writeAppEnvs } from './app-env.mjs'
import {
  allocateAppPorts,
  branchName,
  dbSuffix,
  parseLane,
  parsePhase,
  worktreeDirName,
} from './allocate.mjs'
import { readEnvFile, writeEnvFile } from './env-file.mjs'
import {
  ensureLinkTokenKeys,
  ensureOrderLinkKey,
  LINK_KEY_VARIABLE,
  ORDER_LINK_KEY_VARIABLE,
} from './link-keys.mjs'
import { ensureLocalProductionBuild, LOCAL_BUILD_VARIABLE } from './local-build.mjs'
import { addWorktree, listWorktrees, otherClaims, pathKey, topLevel } from './git.mjs'

const USAGE = `usage:
  pnpm worktree <phase> <lane> [--base <ref>] [--force]
  pnpm worktree:env <phase> <lane> [--force] [--out <dir>]

  <phase>   the TASKS.md phase number (1-60)
  <lane>    a PARALLEL-TRACKS.md §1 lane (HAR, SCH, ...) or a split such as ARC-P
  --base    the ref a new branch starts from (default: main)
  --force   overwrite PORT / DB_SUFFIX / DATABASE_URL / hosts when they
            differ (a generated secret or LOCAL_PRODUCTION_BUILD is never
            overwritten)
  --out     worktree:env only: write the files under <dir>, not the worktree`

const HEADER = [
  '# Local settings for this worktree (gitignored). PORT, DB_SUFFIX, a dev',
  '# LINK_TOKEN_KEYS ring and LOCAL_PRODUCTION_BUILD=1 were written by',
  '# `pnpm worktree:env`; add other secrets by hand, never commit them.',
  '# Each app reads its own engine/apps/<app>/.env.local (written alongside).',
]

class UsageError extends Error {}

function parseArgs(argv) {
  const args = { mode: 'create', positional: [], base: 'main', force: false, out: null }
  const rest = [...argv]
  if (rest[0] === 'env') {
    args.mode = 'env'
    rest.shift()
  }
  while (rest.length > 0) {
    const arg = rest.shift()
    if (arg === '--force') args.force = true
    else if (arg === '--base') {
      args.base = rest.shift()
      if (!args.base) throw new UsageError('--base needs a ref')
    } else if (arg === '--out') {
      args.out = rest.shift()
      if (!args.out) throw new UsageError('--out needs a directory')
    } else if (arg === '-h' || arg === '--help') args.help = true
    else if (arg.startsWith('-')) throw new UsageError(`unknown option ${arg}`)
    else args.positional.push(arg)
  }
  if (args.help) return args
  if (args.positional.length !== 2) throw new UsageError('expected <phase> and <lane>')
  if (args.mode === 'env' && args.base !== 'main') {
    throw new UsageError('--base only applies to `pnpm worktree`')
  }
  if (args.mode !== 'env' && args.out !== null) {
    throw new UsageError('--out only applies to `pnpm worktree:env`')
  }
  return args
}

/** Writes PORT, DB_SUFFIX and (when absent) a dev link-key ring into `target`'s .env.local. */
function writeWorktreeEnv({ target, out = target, phase, lane, force = false, log = console.log }) {
  const claims = otherClaims(target, target)
  const suffix = dbSuffix(phase, lane)
  const clash = claims.find((claim) => claim.suffix === suffix)
  if (clash) {
    throw new Error(
      `DB_SUFFIX ${suffix} is already used by ${clash.path}. Two worktrees on one phase and lane ` +
        'would share databases: give this one a distinct lane label (e.g. ARC-P and ARC-D).',
    )
  }
  const used = new Set(claims.flatMap((claim) => claim.ports))
  const ports = allocateAppPorts(phase, lane, used)
  const port = ports.gallery
  const file = join(out, '.env.local')
  mkdirSync(out, { recursive: true })
  const rootEnv = readEnvFile(file)
  const wanted = { PORT: String(port), DB_SUFFIX: suffix }
  const outcome = writeEnvFile(file, wanted, { force, header: HEADER })

  log(`${file}`)
  for (const [key, value] of Object.entries(wanted)) {
    const note =
      outcome[key] === 'kept' ? ' (existing value differs, kept; --force overwrites)' : ''
    log(`  ${key}=${value}  ${outcome[key]}${note}`)
  }
  // The ring is a secret: its outcome is logged, its value never is.
  outcome[LINK_KEY_VARIABLE] = ensureLinkTokenKeys(file)
  const ringNote =
    outcome[LINK_KEY_VARIABLE] === 'added'
      ? 'a fresh dev ring (one current key, 32 random bytes)'
      : 'an existing ring is never overwritten'
  log(`  ${LINK_KEY_VARIABLE}=…  ${outcome[LINK_KEY_VARIABLE]}: ${ringNote}`)
  // The order-link key is a secret too: its outcome is logged, its value never is.
  outcome[ORDER_LINK_KEY_VARIABLE] = ensureOrderLinkKey(file)
  log(
    `  ${ORDER_LINK_KEY_VARIABLE}=…  ${outcome[ORDER_LINK_KEY_VARIABLE]}: ${
      outcome[ORDER_LINK_KEY_VARIABLE] === 'added'
        ? 'a fresh dev key (32 random bytes)'
        : 'an existing key is never overwritten'
    }`,
  )
  outcome[LOCAL_BUILD_VARIABLE] = ensureLocalProductionBuild(file)
  const buildNote =
    outcome[LOCAL_BUILD_VARIABLE] === 'added'
      ? 'a production build on a loopback SITE_URL runs as local here'
      : 'an existing value is never overwritten'
  log(
    `  ${LOCAL_BUILD_VARIABLE}=${currentLocalBuild(file)}  ${outcome[LOCAL_BUILD_VARIABLE]}: ${buildNote}`,
  )
  const apps = writeAppEnvs({
    root: out,
    plan: appEnvPlan({ suffix, ports, pg: postgresEnv(rootEnv) }),
    force,
    log,
  })
  // A kept value was not allocated here, so it may clash; say so rather than guess.
  const final = readEnvFile(file)
  for (const claim of claims) {
    for (const [app, { file: appFile }] of Object.entries(apps)) {
      const appPort = Number(readEnvFile(appFile).get('PORT'))
      if (claim.ports.includes(appPort)) {
        console.warn(`warning: PORT ${appPort} (${app}) is also used by ${claim.path}`)
      }
    }
    if (claim.suffix !== null && claim.suffix === final.get('DB_SUFFIX')) {
      console.warn(`warning: DB_SUFFIX ${claim.suffix} is also used by ${claim.path}`)
    }
  }
  return { file, port, ports, suffix, outcome, apps }
}

/** The value now in the file (not a secret, so it may be logged). */
function currentLocalBuild(file) {
  return readEnvFile(file).get(LOCAL_BUILD_VARIABLE)
}

function createWorktree({ phase, lane, base, force, cwd }) {
  const [main] = listWorktrees(cwd)
  const dir = join(dirname(main.path), worktreeDirName(basename(main.path), phase, lane))
  const branch = branchName(phase, lane)
  const known = listWorktrees(cwd).find((entry) => pathKey(entry.path) === pathKey(dir))

  if (known) {
    if (known.branch !== branch) {
      throw new Error(`${dir} is a worktree on ${known.branch ?? 'a detached HEAD'}, not ${branch}`)
    }
    console.log(`worktree ${dir} already exists on ${branch}; writing .env.local only`)
  } else {
    if (existsSync(dir)) throw new Error(`${dir} exists and is not a worktree of this repository`)
    addWorktree({ dir, branch, base, cwd: main.path })
    console.log(`created worktree ${dir} on ${branch}`)
  }
  writeWorktreeEnv({ target: dir, phase, lane, force })
  console.log(`next: cd "${dir}" && pnpm install && pnpm db:fresh && pnpm db:fresh --app shop`)
}

function main(argv) {
  const args = parseArgs(argv)
  if (args.help) {
    console.log(USAGE)
    return
  }
  const phase = parsePhase(args.positional[0])
  const lane = parseLane(args.positional[1])
  const cwd = process.cwd()
  if (args.mode === 'env') {
    const target = topLevel(cwd)
    const out = args.out === null ? target : resolve(args.out)
    writeWorktreeEnv({ target, out, phase, lane, force: args.force })
  } else {
    createWorktree({ phase, lane, base: args.base, force: args.force, cwd })
  }
}

try {
  main(process.argv.slice(2))
} catch (error) {
  const detail = error.stderr ? String(error.stderr).trim() : error.message
  console.error(`worktree: ${detail}`)
  if (error instanceof UsageError) console.error(USAGE)
  process.exitCode = error instanceof UsageError ? 2 : 1
}
