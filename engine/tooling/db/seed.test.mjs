import { describe, expect, it } from 'vitest'

import { runSeed, seedCommand } from './seed.mjs'

describe('the db:fresh seed hint', () => {
  it('names the seed command of the app whose database was made', () => {
    expect(seedCommand('web')).toBe('pnpm data:seed')
    expect(seedCommand()).toBe('pnpm data:seed')
    expect(seedCommand('shop')).toBe('pnpm data:seed --app shop')
    expect(seedCommand('gallery')).toBe('pnpm data:seed --app gallery')
  })

  it('prints it after db:fresh, for the gallery as for the shop', async () => {
    const lines = []
    await runSeed({ database: 'indies_gallery_x', app: 'gallery', log: (l) => lines.push(l) })
    expect(lines).toEqual([
      '[db] seed indies_gallery_x: not part of db:fresh — run `pnpm data:seed --app gallery`',
    ])
  })
})
