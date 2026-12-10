/**
 * A shop page drawn from its sections (`server/shop/pages/blocks`), in order — one renderer for a
 * page the CMS holds and for the built-in one (`./defaults`). Each block maps to the section the
 * design drew for it; the map is typed over every block type, so a block added without a renderer
 * fails to compile.
 *
 * `frame` is the page's outer edge: `home` lifts the first section under the clear header (the
 * home hero sits beneath it), `page` starts below the header, `bare` leaves the edge to the one
 * section that draws its own (the stores directory). A page whose sections bring no h1 gets its
 * title as the h1.
 *
 * The home (TASKS.md 28.2) takes its order from `../sections/home-order`: the same-day promise,
 * Wall Decor, the latest articles and the stores — sections that are not blocks — placed beside the
 * blocks they follow, the Antiques last.
 */
import { Fragment, type CSSProperties, type ReactNode } from 'react'

import { createHref, SITES, type SiteLocale } from '@engine/config/sites'

import type { ListingType, ShopBlockType, ShopBlockVM } from '../../../server/shop/pages/blocks'
import { FeaturedProducts } from '../home/featured-products'
import { Hero } from '../home/hero'
import homeStyles from '../home/home.module.css'
import { homeText } from '../home/home-messages'
import { Process } from '../home/process'
import { Originals, Story } from '../home/sections'
import { ShopBy } from '../home/shop-by'
import { Enquiry, PartnerSignIn } from '../partnership/enquiry-sections'
import { FactStrip, Offer, PageHero } from '../partnership/page-sections'
import pageStyles from '../partnership/partnership-page.module.css'
import {
  CallToActionSection,
  FaqSection,
  ImageTextSection,
  PageTitle,
  TextSection,
} from './content-blocks'
import { LatestArticles } from '../sections/articles'
import { homeOrder, type BuiltInSection } from '../sections/home-order'
import { HomeStores } from '../sections/home-stores'
import { PromoBanner } from '../sections/promo'
import { WallDecorRail } from '../sections/shop-by-rails'
import { DocumentLinkSection, VideoSection } from './media-blocks'
import { StoreDirectory } from './store-directory'
import backgroundStyles from './background.module.css'

type Locale = 'en' | 'id'

/** `opens`: the block is the first of a framed page, right under the header. */
type Context = {
  readonly locale: Locale
  readonly offerOrdinal: number
  readonly opens: boolean
  readonly slots: Slots
}

/** A listing page's main content, drawn by its route, for its block's place (`./listing-page`). */
export type Slots = { readonly [Type in ListingType]?: ReactNode }

type Renderers = {
  readonly [Type in ShopBlockType]: (
    block: Extract<ShopBlockVM, { type: Type }>,
    context: Context,
  ) => ReactNode
}

const RENDERERS: Renderers = {
  homeHero: (block, { locale }) => <Hero locale={locale} block={block} t={homeText(locale)} />,
  categoryRail: (block, { locale }) => (
    <ShopBy
      locale={locale}
      t={homeText(locale)}
      title={block.title}
      linkLabel={block.linkLabel}
      allHref={createHref(SITES.shop)('collection', {}, locale)}
    />
  ),
  productRail: (block, { locale }) => (
    <FeaturedProducts
      locale={locale}
      t={homeText(locale)}
      block={block}
      allHref={createHref(SITES.shop)('browse', {}, locale)}
    />
  ),
  steps: (block, { locale }) => <Process locale={locale} block={block} />,
  story: (block, { locale }) => <Story locale={locale} block={block} />,
  originals: (block, { locale }) => <Originals locale={locale} block={block} />,
  pageHero: (block, { locale, opens }) => <PageHero locale={locale} block={block} opens={opens} />,
  factStrip: (block) => <FactStrip block={block} />,
  offer: (block, { locale, offerOrdinal }) => (
    <Offer locale={locale} block={block} ordinal={offerOrdinal} />
  ),
  enquiry: (block, { locale }) => <Enquiry locale={locale} block={block} />,
  partnerSignIn: (block, { locale }) => <PartnerSignIn locale={locale} block={block} />,
  text: (block) => <TextSection block={block} />,
  imageText: (block) => <ImageTextSection block={block} />,
  faq: (block) => <FaqSection block={block} />,
  callToAction: (block) => <CallToActionSection block={block} />,
  storeDirectory: (block, { locale }) => <StoreDirectory locale={locale} block={block} />,
  video: (block, { locale }) => <VideoSection locale={locale} block={block} />,
  documentLink: (block, { locale }) => <DocumentLinkSection locale={locale} block={block} />,
  // The home's self-filling sections, where the editor placed them (`../sections/home-order`).
  sameDayPromo: (_block, { locale }) => BUILT_IN.promo(locale),
  wallDecorRail: (_block, { locale }) => BUILT_IN.wallDecor(locale),
  latestArticles: (_block, { locale }) => BUILT_IN.articles(locale),
  homeStores: (_block, { locale }) => BUILT_IN.stores(locale),
  shopListing: (_block, { slots }) => slots.shopListing ?? null,
  collectionsGrid: (_block, { slots }) => slots.collectionsGrid ?? null,
  articlesList: (_block, { slots }) => slots.articlesList ?? null,
}

const BUILT_IN: { readonly [Section in BuiltInSection]: (locale: Locale) => ReactNode } = {
  promo: (locale) => <PromoBanner locale={locale} />,
  wallDecor: (locale) => <WallDecorRail locale={locale} id="home-wall-decor" />,
  articles: (locale) => <LatestArticles locale={locale} />,
  stores: (locale) => <HomeStores locale={locale} />,
}

const HEADED: ReadonlySet<ShopBlockType> = new Set(['homeHero', 'pageHero', 'storeDirectory'])

function render(block: ShopBlockVM, context: Context): ReactNode {
  const renderer = RENDERERS[block.type] as (block: ShopBlockVM, context: Context) => ReactNode
  return renderer(block, context)
}

/**
 * A section with the editor's background colour: a box-less wrapper hands the colour to the
 * section's own box, and turns its words light on a dark colour.
 */
function coloured(block: ShopBlockVM, drawn: ReactNode): ReactNode {
  // The home hero colours its two halves itself (`../home/hero`).
  if (!block.background || block.type === 'homeHero') return drawn
  const { colour, dark } = block.background
  return (
    <div
      className={backgroundStyles.coloured}
      data-contrast={dark ? 'dark' : 'light'}
      style={{ '--block-background': colour } as CSSProperties}
    >
      {drawn}
    </div>
  )
}

type Props = {
  readonly blocks: readonly ShopBlockVM[]
  readonly locale: SiteLocale
  readonly frame: 'home' | 'page' | 'bare'
  /** The page's title: drawn as the h1 when no section brings its own. */
  readonly title?: string
  readonly slots?: Slots
}

export function ShopBlocks({ blocks, locale, frame, title, slots = {} }: Props) {
  const lang: Locale = locale === 'id' ? 'id' : 'en'
  const headed = blocks.some((block) => HEADED.has(block.type))
  let offers = 0
  const drawBlock = (block: ShopBlockVM, index = -1) => {
    const offerOrdinal = block.type === 'offer' ? offers++ : offers
    const opens = frame === 'page' && index === 0
    return (
      <Fragment key={block.id}>
        {coloured(block, render(block, { locale: lang, offerOrdinal, opens, slots }))}
      </Fragment>
    )
  }
  const sections = (
    <>
      {!headed && title ? <PageTitle title={title} /> : null}
      {frame === 'home'
        ? homeOrder(blocks).map((item) =>
            item.kind === 'block' ? (
              drawBlock(item.block)
            ) : (
              <Fragment key={item.kind}>{BUILT_IN[item.kind](lang)}</Fragment>
            ),
          )
        : blocks.map((block, index) => drawBlock(block, index))}
    </>
  )
  if (frame === 'bare') return sections
  return <div className={frame === 'home' ? homeStyles.wrap : pageStyles.wrap}>{sections}</div>
}
