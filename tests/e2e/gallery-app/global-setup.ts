/**
 * The gallery app's accounts (TASKS.md 25.7.a; 25.1.c's roles `owner` and `editor`), made once
 * before any worker starts. The gallery's database is its own (`indies_gallery_<suffix>`), seeded
 * without staff: the owner is the first to register (first-register answers 403 once one exists),
 * and the owner makes the editor over REST, as the admin would. Both are signed in once and their
 * tokens kept (`../support/sessions.ts`: sign-in is limited per address). Idempotent: an account
 * that exists is only signed in, and a saved token the server still accepts is reused.
 *
 * REST goes to 127.0.0.1 with the gallery's `Host`: Node's resolver may not map `*.localhost`.
 */
import { request } from '@playwright/test'

import { ACCOUNTS, PASSWORD } from '../admin/accounts'
import { localPort } from '../admin/local.mjs'
import { forgetTokens, readSessions, saveTokens } from '../support/sessions'

const GALLERY_HOST = process.env.E2E_GALLERY_HOST ?? 'gallery.localhost'

export default async function globalSetup(): Promise<void> {
  const port = localPort()
  const api = await request.newContext({
    baseURL: `http://127.0.0.1:${port}`,
    extraHTTPHeaders: { Host: `${GALLERY_HOST}:${port}` },
  })
  const accepted = async (token: string): Promise<boolean> => {
    const res = await api.get('/api/users/me', { headers: { Authorization: `JWT ${token}` } })
    return res.ok() && Boolean(((await res.json()) as { user?: unknown }).user)
  }
  const login = async (email: string): Promise<string | null> => {
    const res = await api.post('/api/users/login', { data: { email, password: PASSWORD } })
    return res.ok() ? (((await res.json()) as { token?: string }).token ?? null) : null
  }
  const session = async (email: string): Promise<string | null> => {
    const saved = readSessions()[email]
    if (saved && (await accepted(saved))) return saved
    if (saved) forgetTokens([email])
    const token = await login(email)
    if (token) saveTokens({ [email]: token })
    return token
  }
  try {
    // A cold server compiles nothing, but its first answer opens the database pool: wait for it.
    const health = await api.get('/api/health', { timeout: 120_000 })
    if (!health.ok()) throw new Error(`/api/health answered ${health.status()}`)
    let owner = await session(ACCOUNTS.owner.email)
    if (!owner) {
      const first = await api.post('/api/users/first-register', {
        data: {
          email: ACCOUNTS.owner.email,
          password: PASSWORD,
          confirmPassword: PASSWORD,
          name: ACCOUNTS.owner.name,
        },
      })
      if (!first.ok() && first.status() !== 403) {
        throw new Error(`first-register answered ${first.status()}: ${await first.text()}`)
      }
      owner = await session(ACCOUNTS.owner.email)
    }
    if (!owner) throw new Error('the owner could not sign in on the gallery')

    const auth = { Authorization: `JWT ${owner}` }
    const email = ACCOUNTS.editor.email
    const found = await api.get(
      `/api/users?where[email][equals]=${encodeURIComponent(email)}&limit=1&depth=0`,
      { headers: auth },
    )
    const exists = found.ok() && ((await found.json()) as { docs: unknown[] }).docs.length > 0
    if (!exists) {
      const made = await api.post('/api/users', {
        headers: auth,
        data: { email, password: PASSWORD, name: ACCOUNTS.editor.name, role: 'editor' },
      })
      if (!made.ok())
        throw new Error(`the owner made no editor: ${made.status()} ${await made.text()}`)
    }
    if (!(await session(email))) throw new Error('the editor could not sign in on the gallery')
  } finally {
    await api.dispose()
  }
}
