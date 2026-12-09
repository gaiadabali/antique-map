/**
 * The activity log on a real, pushed Postgres (`@engine/cms-core/collections/activity-log`): a
 * staff member's change, publish and delete and a setting changed each write one row naming who,
 * what (the record and where, as the sidebar names it) and which fields — never the values; a sign-in and a refused one are logged; a write with no
 * staff member (a seed, a webhook) is not; the owner alone reads the log and nobody writes it.
 */
import { invalidationBatch } from '@engine/cache'
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { makeProduct } from '../collections/stock-levels/shop.test-support'
import { PASSWORD, server, startStaffStack, type StaffStack } from '../db/staff-stack.test-support'

type Row = {
  action: string
  userEmail: string
  target: string
  docId: string
  docTitle: string
  fields: string
  summary: string
}

describe.skipIf(!server)('the activity log, on a real database', () => {
  let stack: StaffStack

  beforeAll(async () => {
    stack = await startStaffStack('cms_activity_log_test', (config, key) =>
      getPayload({ config, key }),
    )
  }, 180_000)
  afterAll(() => stack?.stop(), 60_000)

  const read = async (where: Record<string, unknown>) =>
    (
      await stack.payload.find({
        collection: 'activity-log' as never,
        where: where as never,
        sort: '-id',
        limit: 50,
        depth: 0,
      })
    ).docs as unknown as Row[]

  /**
   * The newest rows first, read past access as a test may — once at least `count` are there: a
   * row is written just after the save it describes, never inside it (`./plugin`), so a test
   * waits for it (two seconds at most; a row that should not exist is looked for that long).
   */
  const rows = async (where: Record<string, unknown> = {}, count = 1) => {
    let found = await read(where)
    for (let waited = 0; found.length < count && waited < 2000; waited += 100) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      found = await read(where)
    }
    return found
  }

  it('logs each staff sign-in, and a refused one with the address tried', async () => {
    const signIns = await rows({ action: { equals: 'login' } }, 3)
    expect(signIns.map((row) => row.userEmail).sort()).toEqual([
      'editor@staff.test',
      'owner@staff.test',
      'store@staff.test',
    ])
    const refused = await stack.rest('POST', '/api/users/login', {
      json: { email: 'editor@staff.test', password: `${PASSWORD}-wrong` },
    })
    expect(refused.status).toBe(401)
    const [failed] = await rows({ action: { equals: 'login-failed' } })
    expect(failed).toMatchObject({ userEmail: 'editor@staff.test', target: 'Staff' })
  })

  it('logs a staff member’s change with the fields by name, never their values', async () => {
    const product = await makeProduct(stack.payload, 'OEI-LOG', ['OEI-LOG-A3'])
    expect(await rows({ docId: { equals: String(product.id) } })).toEqual([])

    const changed = await stack.rest('PATCH', `/api/products/${product.id}`, {
      as: 'editor',
      json: { price: 175_000 },
    })
    expect(changed.status).toBe(200)
    const [row] = await rows({ docId: { equals: String(product.id) } })
    expect(row).toMatchObject({
      action: 'update',
      userEmail: 'editor@staff.test',
      target: 'Products',
    })
    expect(row?.fields.split(', ')).toContain('price')
    expect(JSON.stringify(row)).not.toContain('175000')
  })

  it('logs a setting changed and a delete', async () => {
    // As the admin would, signed in, inside the cache-invalidation batch a save outside a request
    // needs (the settings' and themes' tags are expired after the write).
    const owner = stack.users.owner as never
    await invalidationBatch().operation((context) =>
      stack.payload.updateGlobal({
        context,
        slug: 'site-settings',
        user: owner,
        overrideAccess: false,
        data: { shop: { newsletter: { enabled: false } } } as never,
      }),
    )
    const [global] = await rows({ target: { equals: 'Site settings' } })
    expect(global).toMatchObject({ action: 'update', userEmail: 'owner@staff.test' })
    expect(global?.fields).toBe('shop')

    const theme = await invalidationBatch().operation((context) =>
      stack.payload.create({
        context,
        collection: 'themes',
        data: { label: 'Log theme', slug: 'log-theme' } as never,
      }),
    )
    expect(
      await rows({ docTitle: { equals: 'Log theme' } }),
      'a write with no staff member',
    ).toEqual([])
    await invalidationBatch().operation((context) =>
      stack.payload.delete({
        context,
        collection: 'themes',
        id: theme.id,
        user: owner,
        overrideAccess: false,
      }),
    )
    const [deleted] = await rows({ action: { equals: 'delete' } })
    expect(deleted).toMatchObject({ target: 'Themes', docTitle: 'Log theme' })
  })

  it('lets the owner alone read the log, and nobody write it', async () => {
    expect((await stack.rest('GET', '/api/activity-log', { as: 'owner' })).status).toBe(200)
    expect((await stack.rest('GET', '/api/activity-log', { as: 'editor' })).status).toBe(403)
    expect((await stack.rest('GET', '/api/activity-log')).status).toBe(403)
    const forged = await stack.rest('POST', '/api/activity-log', {
      as: 'owner',
      json: { action: 'login', summary: 'forged' },
    })
    expect(forged.status).toBe(403)
  })

  // Last: it drops the log's table. A database not yet migrated (no `activity_log`) once turned
  // every sign-in back to the login screen — the row's failed insert aborted the sign-in's own
  // transaction. A row that cannot be written must leave the sign-in and the save untouched.
  it('never fails a sign-in or a save when its row cannot be written', async () => {
    await stack.pool.query('DROP TABLE activity_log CASCADE')
    const signIn = await stack.rest('POST', '/api/users/login', {
      json: { email: 'editor@staff.test', password: PASSWORD },
    })
    expect(signIn.status).toBe(200)
    expect(typeof signIn.body?.token).toBe('string')
    const product = await makeProduct(stack.payload, 'OEI-NOLOG', ['OEI-NOLOG-A3'])
    const changed = await stack.rest('PATCH', `/api/products/${product.id}`, {
      as: 'editor',
      json: { price: 180_000 },
    })
    expect(changed.status).toBe(200)
  })
})
