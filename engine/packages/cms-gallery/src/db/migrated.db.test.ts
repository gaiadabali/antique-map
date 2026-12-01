/**
 * TASKS.md 25.1.c on the gallery's **migrated** database (`./migrated-stack.test-support`, built by
 * the gallery's own initial migration, not pushed), over REST through Payload's own handler — what
 * the admin's sign-in and forms use:
 *
 * - the first account, made as the create-first-user screen makes it, is the owner; the owner adds
 *   an editor; both sign in, each with their own role, and the gallery offers no other role;
 * - the asking price is the owner's alone: an editor neither reads it nor changes it;
 * - the last owner cannot be demoted or deleted (the backstop trigger), nor `users` truncated;
 * - the extensions are there, and no record carries `site`.
 */
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { server, startGalleryStack, type GalleryStack } from './migrated-stack.test-support'

const PASSWORD = 'gallery-migrated-password-1'

async function sqlError(stack: GalleryStack, text: string): Promise<Error | null> {
  try {
    await stack.pool.query(text)
    return null
  } catch (error) {
    return error as Error
  }
}

describe.skipIf(!server)('the gallery on its migrated database (25.1)', () => {
  let stack: GalleryStack
  const tokens = { owner: '', editor: '' }
  const ids = { owner: 0, editor: 0 }

  beforeAll(async () => {
    stack = await startGalleryStack('migrated_test', (config, key) =>
      getPayload({ config, key, disableOnInit: true }),
    )
  }, 240_000)
  afterAll(() => stack?.stop(), 60_000)

  it('makes the first account the owner, and signs the owner and an editor in', async () => {
    const first = await stack.rest('POST', '/api/users/first-register', {
      json: { email: 'owner@gallery.test', password: PASSWORD, name: 'Owner' },
    })
    expect(first.status).toBe(200)
    const owner = first.body?.user as { id: number; role: string }
    expect(owner.role).toBe('owner')
    ids.owner = owner.id

    const login = (email: string) =>
      stack.rest('POST', '/api/users/login', { json: { email, password: PASSWORD } })
    tokens.owner = (await login('owner@gallery.test')).body?.token as string
    expect(tokens.owner).toEqual(expect.any(String))

    const added = await stack.rest('POST', '/api/users', {
      token: tokens.owner,
      json: { email: 'editor@gallery.test', password: PASSWORD, name: 'Editor', role: 'editor' },
    })
    expect(added.status).toBe(201)
    ids.editor = (added.body?.doc as { id: number }).id
    const signedIn = await login('editor@gallery.test')
    expect(signedIn.status).toBe(200)
    tokens.editor = signedIn.body?.token as string
    const me = await stack.rest('GET', '/api/users/me', { token: tokens.editor })
    expect((me.body?.user as { role: string }).role).toBe('editor')

    // The gallery has no store staff: the role does not exist here.
    const store = await stack.rest('POST', '/api/users', {
      token: tokens.owner,
      json: { email: 'store@gallery.test', password: PASSWORD, name: 'Store', role: 'store' },
    })
    expect(store.status).toBe(400)
    // An editor manages no staff.
    const byEditor = await stack.rest('POST', '/api/users', {
      token: tokens.editor,
      json: { email: 'x@gallery.test', password: PASSWORD, name: 'X' },
    })
    expect(byEditor.status).toBe(403)
  })

  it('shows the asking price to the owner alone; an editor neither reads nor changes it', async () => {
    const work = await stack.payload.create({
      collection: 'works',
      draft: true,
      data: { title: 'Bali by François Valentijn, c. 1726', askingPrice: 18_000 } as never,
    })
    const read = async (token?: string) =>
      (await stack.rest('GET', `/api/works/${work.id}?draft=true&depth=0`, { token })).body
    expect(await read(tokens.owner)).toMatchObject({ askingPrice: 18_000 })
    const asEditor = await read(tokens.editor)
    expect(asEditor).toMatchObject({ id: work.id })
    expect(asEditor).not.toHaveProperty('askingPrice')

    const edited = await stack.rest('PATCH', `/api/works/${work.id}?draft=true`, {
      token: tokens.editor,
      json: { askingPrice: 1, title: 'Bali, retitled by the editor' },
    })
    expect(edited.status).toBe(200)
    const stored = await stack.payload.findByID({
      collection: 'works',
      id: work.id,
      draft: true,
      depth: 0,
    })
    expect(stored).toMatchObject({ title: 'Bali, retitled by the editor', askingPrice: 18_000 })
  }, 60_000)

  it('keeps an owner: the last one is neither demoted nor deleted, and users is never truncated', async () => {
    const demote = await sqlError(stack, `UPDATE users SET role = 'editor' WHERE id = ${ids.owner}`)
    expect(demote?.message).toMatch(/last owner/)
    const remove = await sqlError(stack, `DELETE FROM users WHERE id = ${ids.owner}`)
    expect(remove?.message).toMatch(/last owner/)
    expect((await sqlError(stack, 'TRUNCATE users CASCADE'))?.message).toMatch(/truncated/)
  })

  it('has the search extensions and holds no site anywhere', async () => {
    const extensions = await stack.pool.query(
      `SELECT extname FROM pg_extension WHERE extname IN ('unaccent', 'pg_trgm') ORDER BY 1`,
    )
    expect(extensions.rows.map((row) => row.extname)).toEqual(['pg_trgm', 'unaccent'])
    const { rows } = await stack.pool.query(
      `SELECT count(*) AS n FROM information_schema.columns
        WHERE table_schema = 'public' AND column_name IN ('site', 'store_id')`,
    )
    expect(Number(rows[0]!.n)).toBe(0)
  })
})
