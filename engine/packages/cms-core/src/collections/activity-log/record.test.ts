/** What an activity-log row says (`./record`): the action, the fields changed by name, the record. */
import { describe, expect, it } from 'vitest'

import { actionOf, changedFields, titleOf } from './record'

describe('changedFields', () => {
  it('names the fields whose value changed, never bookkeeping or an account’s secrets', () => {
    const before = { id: 1, name: 'Map', price: 100, updatedAt: 'a', hash: 'x', stock: [1] }
    const after = { id: 1, name: 'Map', price: 120, updatedAt: 'b', hash: 'y', stock: [1, 2] }
    expect(changedFields(before, after)).toEqual(['price', 'stock'])
  })

  it('takes a populated relation and its bare id as the same value', () => {
    const before = { category: { id: 4, name: 'Maps', updatedAt: 't' } }
    expect(changedFields(before, { category: 4 })).toEqual([])
    expect(changedFields(before, { category: 5 })).toEqual(['category'])
  })

  it('names a field added or removed', () => {
    expect(changedFields({ a: 1 }, { a: 1, b: 2 })).toEqual(['b'])
    expect(changedFields(null, { a: 1 })).toEqual(['a'])
  })
})

describe('actionOf', () => {
  const draft = { _status: 'draft' }
  const published = { _status: 'published' }

  it('tells a publish, an unpublish and a draft saved over a published document apart', () => {
    expect(actionOf('update', draft, published, false)).toBe('publish')
    expect(actionOf('create', null, published, false)).toBe('publish')
    expect(actionOf('update', published, draft, false)).toBe('unpublish')
    expect(actionOf('update', published, draft, true)).toBe('draft')
    expect(actionOf('update', draft, draft, true)).toBe('draft')
  })

  it('is a plain create or update without drafts', () => {
    expect(actionOf('create', null, {}, false)).toBe('create')
    expect(actionOf('create', null, draft, true)).toBe('create')
    expect(actionOf('update', {}, {}, false)).toBe('update')
    expect(actionOf('update', published, published, false)).toBe('update')
  })
})

describe('titleOf', () => {
  it('names a record as staff know it, else by its id', () => {
    expect(titleOf({ title: ' Bali 1724 ', sku: 'X' }, 3)).toBe('Bali 1724')
    expect(titleOf({ orderNumber: 100019 }, 3)).toBe('100019')
    expect(titleOf({ email: 'a@b.test' }, 3)).toBe('a@b.test')
    expect(titleOf({}, 3)).toBe('#3')
    expect(titleOf(null, undefined)).toBe('')
    expect(titleOf({ name: 'x'.repeat(300) }, 1)).toHaveLength(200)
  })
})
