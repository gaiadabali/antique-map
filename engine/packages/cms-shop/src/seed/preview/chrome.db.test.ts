/**
 * The header's menu written into the CMS (`./chrome`), on a real, pushed Postgres: while empty,
 * the site's own links, each a part of the shop, in both languages; the footer is left as it is;
 * a second run writes nothing, and an owner's menu is never overwritten.
 */
import { invalidationBatch } from '@engine/cache'
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { server, startStaffStack, type StaffStack } from '../../db/staff-stack.test-support'
import { SHOP_MENU, seedShopChrome } from './chrome'

type Link = { label?: string; target?: string; section?: string }
type Global = Record<string, unknown>

describe.skipIf(!server)('the header menu seed, on a real database', () => {
  let stack: StaffStack

  beforeAll(async () => {
    stack = await startStaffStack('cms_shop_chrome_test', (config, key) =>
      getPayload({ config, key }),
    )
  }, 180_000)
  afterAll(() => stack?.stop(), 60_000)

  const run = () =>
    invalidationBatch().operation((context) => seedShopChrome({ payload: stack.payload, context }))
  const read = (slug: 'shop-header' | 'shop-footer', locale: 'en' | 'id') =>
    stack.payload.findGlobal({ slug, locale, depth: 0 }) as Promise<Global>

  it('writes the site’s own links, in both languages, while the menu is empty', async () => {
    expect(await run()).toEqual({ header: true })
    for (const locale of ['en', 'id'] as const) {
      const menu = (await read('shop-header', locale)).mainMenu as Link[]
      expect(menu.map((link) => [link.target, link.section, link.label])).toEqual(
        SHOP_MENU.map((link) => ['section', link.section, link.label[locale]]),
      )
    }
    // The footer keeps drawing the menu's links, untitled, as it did: no column is made.
    expect((await read('shop-footer', 'en')).footerColumns ?? []).toEqual([])
  })

  it('writes nothing more, and never over the owner’s own menu', async () => {
    expect(await run()).toEqual({ header: false })
    await invalidationBatch().operation((context) =>
      stack.payload.updateGlobal({
        slug: 'shop-header',
        context,
        data: { mainMenu: [{ label: 'Gifts', target: 'url', url: '/gifts' }] } as never,
      }),
    )
    expect(await run()).toEqual({ header: false })
    const menu = (await read('shop-header', 'en')).mainMenu as Link[]
    expect(menu.map((link) => link.label)).toEqual(['Gifts'])
  })
})
