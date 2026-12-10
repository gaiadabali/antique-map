/**
 * The shop home's sections as blocks (the redesign of 2026-10-20): the hero, the collections and
 * products rails, how a print is made, the trade story and the bridge to the originals. Each
 * holds its words; the pictures and products come from the catalogue (the hero's lead print, the
 * rails), so a block never goes stale when a product changes — unless the owner picks them: the
 * hero's picture, a rail's products (`./rail-source`; TASKS.md 27.1.c), the story's two pictures,
 * a step's picture and the bridge's two originals (2026-12-10).
 */
import { IMAGES_ONLY } from '@engine/cms-core/collections/media/kinds'
import type { Block } from 'payload'

import { anchor, background, line, lines, link, paragraph, picture, picturePair } from './fields'
import { HOME_SECTION_BLOCKS } from './home-sections'
import { railSource } from './rail-source'

export const HomeHeroBlock: Block = {
  slug: 'homeHero',
  labels: {
    singular: { en: 'Hero — home', id: 'Hero — beranda' },
    plural: { en: 'Heroes — home', id: 'Hero — beranda' },
  },
  fields: [
    line('title', { en: 'Title', id: 'Judul' }, { required: true, max: 120 }),
    paragraph('lede', { en: 'Lede', id: 'Pengantar' }, { max: 400 }),
    {
      type: 'row',
      fields: [
        line('primaryLabel', { en: 'Button', id: 'Tombol' }, { max: 40 }),
        line('secondaryLabel', { en: 'Second link', id: 'Tautan kedua' }, { max: 40 }),
      ],
    },
    link('primaryLink', { en: 'Button goes to', id: 'Tombol menuju' }),
    link('secondaryLink', { en: 'Second link goes to', id: 'Tautan kedua menuju' }),
    lines('signals', { en: 'Signals under the buttons', id: 'Keunggulan di bawah tombol' }, 4),
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      filterOptions: IMAGES_ONLY,
      label: { en: 'Picture', id: 'Gambar' },
      admin: {
        description: {
          en: 'Optional: the picture on the right half. Empty: the first featured product’s print, with its name and price.',
          id: 'Opsional: gambar di separuh kanan. Kosong: cetakan produk unggulan pertama, dengan nama dan harganya.',
        },
      },
    }, // The hero's two halves, each its own colour (the owner, 2026-12-10).
    {
      type: 'row',
      fields: [
        background('background', { en: 'Words side colour', id: 'Warna sisi teks' }, '50%'),
        background(
          'pictureBackground',
          { en: 'Picture side colour', id: 'Warna sisi gambar' },
          '50%',
        ),
      ],
    },
  ],
}

export const CategoryRailBlock: Block = {
  slug: 'categoryRail',
  labels: {
    singular: { en: 'Collections rail', id: 'Deretan koleksi' },
    plural: { en: 'Collections rails', id: 'Deretan koleksi' },
  },
  fields: [
    line(
      'title',
      { en: 'Title', id: 'Judul' },
      {
        max: 80,
        note: {
          en: 'The rail shows every published category that holds a product, in the categories’ order.',
          id: 'Deretan menampilkan setiap kategori terbit yang punya produk, sesuai urutan kategori.',
        },
      },
    ),
    line('linkLabel', { en: 'Link under the rail', id: 'Tautan di bawah deretan' }, { max: 60 }),
  ],
}

export const ProductRailBlock: Block = {
  slug: 'productRail',
  labels: {
    singular: { en: 'Products rail', id: 'Deretan produk' },
    plural: { en: 'Products rails', id: 'Deretan produk' },
  },
  fields: [
    line('title', { en: 'Title', id: 'Judul' }, { max: 80 }),
    line('linkLabel', { en: 'Link under the rail', id: 'Tautan di bawah deretan' }, { max: 60 }),
    ...railSource,
    line('emptyTitle', { en: 'Title while the shop is empty', id: 'Judul saat toko kosong' }),
    paragraph('emptyBody', { en: 'Text while the shop is empty', id: 'Teks saat toko kosong' }),
  ],
}

export const StepsBlock: Block = {
  slug: 'steps',
  labels: {
    singular: { en: 'Numbered steps', id: 'Langkah bernomor' },
    plural: { en: 'Numbered steps', id: 'Langkah bernomor' },
  },
  fields: [
    line('title', { en: 'Title', id: 'Judul' }, { required: true, max: 160 }),
    {
      name: 'steps',
      type: 'array',
      label: { en: 'Steps', id: 'Langkah' },
      minRows: 1,
      maxRows: 6,
      fields: [
        line('title', { en: 'Title', id: 'Judul' }, { required: true, max: 120 }),
        paragraph('body', { en: 'Text', id: 'Teks' }, { max: 600 }),
        picture(
          'image',
          { en: 'Picture', id: 'Gambar' },
          {
            en: 'Optional: the picture above the step. Empty: one of the gallery’s originals (the last step: one of the shop’s prints).',
            id: 'Opsional: gambar di atas langkah. Kosong: salah satu karya asli galeri (langkah terakhir: salah satu cetakan toko).',
          },
        ),
      ],
    },
    anchor('process'),
  ],
}

export const StoryBlock: Block = {
  slug: 'story',
  labels: {
    singular: { en: 'Story with prints', id: 'Cerita dengan cetakan' },
    plural: { en: 'Stories with prints', id: 'Cerita dengan cetakan' },
  },
  fields: [
    line('title', { en: 'Title', id: 'Judul' }, { required: true, max: 160 }),
    paragraph('lead', { en: 'Lead sentence', id: 'Kalimat pembuka' }, { max: 400 }),
    paragraph('body', { en: 'Text', id: 'Teks' }, { max: 1200 }),
    lines('facts', { en: 'Facts', id: 'Fakta' }, 6),
    line('linkLabel', { en: 'Link', id: 'Tautan' }, { max: 60 }),
    link('link', { en: 'Link goes to', id: 'Tautan menuju' }),
    // The two pictures beside the words (the owner's request, 2026-12-08): photographs of the
    // shops, hotels and offices the prints hang in. Empty: the newest products' prints stand in.
    picturePair({
      en: 'Optional. Empty: one of the newest products’ prints.',
      id: 'Opsional. Kosong: cetakan salah satu produk terbaru.',
    }),
  ],
}

export const OriginalsBlock: Block = {
  slug: 'originals',
  labels: {
    singular: { en: 'Bridge to the gallery', id: 'Jembatan ke galeri' },
    plural: { en: 'Bridges to the gallery', id: 'Jembatan ke galeri' },
  },
  fields: [
    line('label', { en: 'Small label', id: 'Label kecil' }, { max: 60 }),
    line('title', { en: 'Title', id: 'Judul' }, { required: true, max: 160 }),
    paragraph('body', { en: 'Text', id: 'Teks' }, { max: 800 }),
    line('linkLabel', { en: 'Link to the gallery', id: 'Tautan ke galeri' }, { max: 60 }),
    // The original on the left half and the one framed beside the words (the owner, 2026-12-10).
    picturePair({
      en: 'Optional. Empty: one of the sister gallery’s originals.',
      id: 'Opsional. Kosong: salah satu karya asli galeri saudara.',
    }),
  ],
}

export const HOME_BLOCKS: readonly Block[] = [
  HomeHeroBlock,
  CategoryRailBlock,
  ProductRailBlock,
  StepsBlock,
  StoryBlock,
  OriginalsBlock,
  ...HOME_SECTION_BLOCKS,
]
