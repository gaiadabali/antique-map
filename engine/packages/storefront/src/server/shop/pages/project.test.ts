import { describe, expect, it } from 'vitest'

import { hrefOf, paragraphsOf, projectBlocks } from './project'

const href = (surface: string) => `/${surface}`

describe("a shop page's blocks, projected", () => {
  it('resolves a shop page, a section and a web address; refuses anything else', () => {
    expect(hrefOf({ to: 'browse' }, href)).toEqual({ href: '/browse', external: false })
    expect(hrefOf({ to: 'anchor', anchor: 'enquire' }, href)).toEqual({
      href: '#enquire',
      external: false,
    })
    expect(hrefOf({ to: 'url', url: 'https://wa.me/62' }, href)).toEqual({
      href: 'https://wa.me/62',
      external: true,
    })
    expect(hrefOf({ to: 'url', url: '/id/belanja' }, href)).toEqual({
      href: '/id/belanja',
      external: false,
    })
    expect(hrefOf({ to: 'url', url: 'javascript:alert(1)' }, href)).toBeNull()
    expect(hrefOf({ to: 'url', url: '//evil.example' }, href)).toBeNull()
    expect(hrefOf({ to: 'anchor', anchor: 'a b' }, href)).toBeNull()
    expect(hrefOf({ to: 'admin' }, href)).toBeNull()
    expect(hrefOf(undefined, href)).toBeNull()
  })

  it('splits paragraphs on blank lines', () => {
    expect(paragraphsOf('One.\n\n  Two.\n \nThree.')).toEqual(['One.', 'Two.', 'Three.'])
    expect(paragraphsOf(null)).toEqual([])
  })

  it('keeps the order, drops a block it cannot draw and one it does not know', () => {
    const blocks = projectBlocks(
      [
        {
          id: 'a',
          blockType: 'homeHero',
          title: 'Old maps, new walls.',
          lede: '',
          primaryLabel: 'Shop prints',
          primaryLink: { to: 'browse' },
          secondaryLabel: 'How',
          secondaryLink: { to: 'anchor', anchor: 'process' },
          signals: [{ text: 'Printed in Bali' }, { text: ' ' }],
        },
        { id: 'b', blockType: 'story', title: '' },
        { id: 'c', blockType: 'somethingNew', title: 'x' },
        {
          id: 'd',
          blockType: 'steps',
          title: 'How',
          anchor: 'process',
          steps: [{ title: 'One', body: 'First.' }, { title: '' }],
        },
        { id: 'e', blockType: 'productRail', title: 'New', category: { id: 7 } },
      ],
      href,
    )
    expect(blocks.map((block) => `${block.id}:${block.type}`)).toEqual([
      'a:homeHero',
      'd:steps',
      'e:productRail',
    ])
    expect(blocks[0]).toMatchObject({
      lede: null,
      primary: { label: 'Shop prints', href: '/browse' },
      secondary: { label: 'How', href: '#process' },
      signals: ['Printed in Bali'],
    })
    expect(blocks[1]).toMatchObject({ steps: [{ title: 'One', body: 'First.' }] })
    expect(blocks[2]).toMatchObject({ products: { source: 'category', categoryId: 7 } })
  })

  it("gives a story its editor's two pictures, or none where a print stands in", () => {
    const [story] = projectBlocks(
      // An unpopulated picture (an id alone, a draft read at depth 0) is no picture.
      [{ id: 's', blockType: 'story', title: 'For shops', firstImage: 12, secondImage: null }],
      href,
    )
    expect(story).toMatchObject({ type: 'story', title: 'For shops', images: [null, null] })
  })

  it("gives the steps, the bridge, the page hero and an offer the editor's pictures", () => {
    const shot = {
      alt: 'A shop in Ubud',
      kind: 'image',
      subject: 'store',
      mimeType: 'image/jpeg',
      filename: 'shop-front.jpg',
    }
    const picture = expect.objectContaining({ alt: 'A shop in Ubud' })
    const [steps, originals, hero, offer] = projectBlocks(
      [
        {
          id: 'p',
          blockType: 'steps',
          title: 'How',
          steps: [{ title: 'One', image: shot }, { title: 'Two' }],
        },
        { id: 'o', blockType: 'originals', title: 'Originals', secondImage: shot },
        { id: 'h', blockType: 'pageHero', title: 'Partners', image: shot },
        { id: 'f', blockType: 'offer', title: 'Resell', firstImage: shot, secondImage: 12 },
      ],
      href,
    )
    expect(steps).toMatchObject({
      steps: [
        { title: 'One', image: picture },
        { title: 'Two', image: null },
      ],
    })
    expect(originals).toMatchObject({ images: [null, picture] })
    expect(hero).toMatchObject({ image: picture })
    // An unpopulated picture (an id alone) is no picture: the stand-in shows.
    expect(offer).toMatchObject({ images: [picture, null] })
  })

  it('leaves out a link whose words or address is missing', () => {
    const [cta] = projectBlocks(
      [{ id: 'x', blockType: 'callToAction', title: 'Visit', linkLabel: 'Go', link: {} }],
      href,
    )
    expect(cta).toMatchObject({ type: 'callToAction', link: null })
  })

  it("carries a section's chosen colour; an empty or malformed one carries none", () => {
    const row = (id: string, background: unknown) => ({
      id,
      blockType: 'text',
      title: 'T',
      body: 'B',
      background,
    })
    const [chosen, empty, malformed] = projectBlocks(
      [row('a', '#' + 'F4EFE6'), row('b', null), row('c', 'red')],
      href,
    )
    expect(chosen).toMatchObject({
      type: 'text',
      background: { colour: '#' + 'f4efe6', dark: false },
    })
    expect(empty).not.toHaveProperty('background')
    expect(malformed).not.toHaveProperty('background')
  })

  it("gives the home hero's two halves their own colours", () => {
    const [hero] = projectBlocks(
      [
        {
          id: 'h',
          blockType: 'homeHero',
          title: 'Hi',
          background: '#' + '3b2a1e',
          pictureBackground: '#' + 'ffffff',
        },
      ],
      href,
    )
    expect(hero).toMatchObject({
      type: 'homeHero',
      background: { colour: '#' + '3b2a1e', dark: true },
      pictureBackground: { colour: '#' + 'ffffff', dark: false },
    })
  })

  it('keeps a self-filling home section as its place and colour alone', () => {
    const blocks = projectBlocks(
      [
        { id: 'w', blockType: 'wallDecorRail', background: '#' + 'eeeeee' },
        { id: 's', blockType: 'homeStores' },
      ],
      href,
    )
    expect(blocks).toEqual([
      { type: 'wallDecorRail', id: 'w', background: { colour: '#' + 'eeeeee', dark: false } },
      { type: 'homeStores', id: 's' },
    ])
  })
})
