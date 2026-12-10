/**
 * The admin's "language" words (`./language-words`): every one replaces a word Payload has, in
 * both admin languages, and none of them says "locale" any more.
 */
import { en } from 'payload/i18n/en'
import { id } from 'payload/i18n/id'
import { describe, expect, it } from 'vitest'

import { LANGUAGE_WORDS } from './language-words'

type Tree = { readonly [key: string]: string | Tree }

const leaves = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value]] : leaves(value, `${prefix}${key}.`),
  )

const at = (tree: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], tree)

describe('LANGUAGE_WORDS', () => {
  it.each([
    ['en', en.translations],
    ['id', id.translations],
  ] as const)('replaces only words Payload has (%s), without "locale"', (language, payload) => {
    const words = leaves(LANGUAGE_WORDS[language] as Tree)
    expect(words.length).toBeGreaterThan(0)
    for (const [path, word] of words) {
      expect(typeof at(payload, path), path).toBe('string')
      expect(word).not.toMatch(/locale|lokal/i)
    }
  })

  it('leaves no Payload word that says "locale" untranslated in English', () => {
    const ours = new Set(leaves(LANGUAGE_WORDS.en as Tree).map(([path]) => path))
    const left = leaves(en.translations as unknown as Tree).filter(
      ([path, word]) =>
        /\blocales?\b/i.test(word.replace(/\{\{locale\}\}/g, '')) && !ours.has(path),
    )
    expect(left).toEqual([])
  })
})
