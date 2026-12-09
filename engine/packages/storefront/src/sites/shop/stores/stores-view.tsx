/**
 * The stores page (13.2; the redesign of 2026-10-20, the handoff's `Stores`; TASKS.md 28.2, the
 * owner's feedback of 2026-11-19): the listing's breadcrumb and head, a hairline sub-nav that
 * sticks under the header (each link to its section's title, and the page glides there), then the
 * two flagship stores, then Lombok, Ubud, Amed and Canggu, two stores each (the UI/UX revision of
 * 2026-12-07). No Nearby and no "N more stores" link (the UI/UX revision of 2026-12-09): the page
 * shows the flagships and the regions' stores only. A section with no
 * store is left out (no flagship set: no flagship section). Each store: the name in the serif, its
 * area, the owner's one address and the hours muted, and the owner's map link
 * (`server/shop/stores/owner-location`). The title, lede and empty note are the page's
 * `storeDirectory` block when it sets them, else the lexicon's.
 */
import type { StaticImageData } from 'next/image'

import type { SiteLocale } from '@engine/config/sites'
import { createHref, SITES } from '@engine/config/sites'

import type { StoreDirectoryVM } from '../../../server/shop/pages/blocks'
import type { StoreDirectoryData, StoreVM } from '../../../server/shop/stores'
import { shopShellText } from '../shell/shell-messages'
import { Crumb } from '../ui/crumb'
import { AreaNav } from '../ui/lazy-islands'
import { storesText, type StoresText } from './copy'
import { StoreCard, type StoreCardData, type StoreCardWords } from './store-card'
import { storePhotoFor } from './store-photos'
import styles from './stores.module.css'

type Props = {
  readonly data: StoreDirectoryData
  readonly locale: SiteLocale
  readonly block: StoreDirectoryVM
}

/** The size an own photograph is drawn at when its record names none (CSS crops it square). */
const OWN_PHOTO_SIZE = 600

type Store = StoreVM & { readonly area: string | null }

/** An area's anchor from its name: `/stores#amed`, `/stores#nusa-dua`; unique on the page. */
export function areaAnchors(names: readonly string[]): readonly string[] {
  const seen = new Map<string, number>()
  return names.map((name) => {
    const base =
      name
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'area'
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    return count === 1 ? base : `${base}-${count}`
  })
}

/**
 * A store as its card draws it: its own photograph when it has a published one, else one of the
 * shared photos chosen here from its name and address (the hash stays on the server). `key` is
 * the card's React key, a position the caller gives — never the store's name or address, which
 * would ship to the browser with the Nearby island; the area line is for Nearby only.
 */
export function cardOf(store: Store, key: string, withPlace = false): StoreCardData {
  const own = store.image
  const shared = own === null ? storePhotoFor(`${store.name}|${store.address ?? ''}`) : null
  return {
    key,
    place: withPlace ? store.area : null,
    hours: store.hours,
    mapUrl: store.mapUrl,
    photo: own
      ? {
          src: own.url,
          ...(own.srcSet !== undefined ? { srcSet: own.srcSet } : {}),
          width: own.width ?? OWN_PHOTO_SIZE,
          height: own.height ?? OWN_PHOTO_SIZE,
          alt: own.alt,
        }
      : {
          src: (shared as StaticImageData).src,
          width: (shared as StaticImageData).width,
          height: (shared as StaticImageData).height,
          alt: '',
        },
  }
}

function cardWords(t: StoresText): StoreCardWords {
  return {
    address: t('stores.address'),
    hours: t('stores.hours'),
    map: t('stores.map'),
    mapLabel: t('stores.mapLabel'),
  }
}

function Cards({ stores, t }: { stores: readonly Store[]; t: StoresText }) {
  const words = cardWords(t)
  return (
    <ul className={styles.grid}>
      {stores.map((store, index) => {
        const card = cardOf(store, String(index))
        return <StoreCard key={card.key} store={card} words={words} />
      })}
    </ul>
  )
}

type Section = {
  readonly anchor: string
  readonly label: string
  readonly stores: readonly Store[]
  /** A region of the four (Lombok, Ubud, Amed, Canggu), its two stores side by side. */
  readonly region: boolean
}

/** The page's section titles in order — the stores page and the home's links share them. */
export function sectionLabels(data: StoreDirectoryData, t: StoresText): readonly string[] {
  return [
    ...(data.flagships.length > 0 ? [t('stores.flagships')] : []),
    ...data.regions.map((group) => t(`stores.region.${group.region}`)),
  ]
}

export function StoresView({ data, locale, block }: Props): React.ReactElement {
  const t = storesText(locale)
  const shell = shopShellText(locale)
  const anchors = areaAnchors(sectionLabels(data, t))
  const sections: Section[] = [
    ...(data.flagships.length > 0
      ? [
          {
            label: t('stores.flagships'),
            stores: data.flagships,
            region: false,
          },
        ]
      : []),
    ...data.regions.map((group) => ({
      label: t(`stores.region.${group.region}`),
      stores: group.stores,
      region: true,
    })),
  ].map((section, index) => ({ ...section, anchor: anchors[index] ?? `area-${index}` }))
  const draw = (section: (typeof sections)[number]) => (
    <section key={section.anchor} className={styles.area} aria-labelledby={section.anchor}>
      <div className={styles.areaHead}>
        <h2 id={section.anchor} className={styles.areaTitle}>
          {section.label}
        </h2>
        {/* A count of one says nothing the single card does not (the skill review of 2026-11-25). */}
        {section.stores.length > 1 ? (
          <span className={styles.count}>
            {t('stores.count', { count: section.stores.length })}
          </span>
        ) : null}
      </div>
      <Cards stores={section.stores} t={t} />
    </section>
  )
  const regions = sections.filter((section) => section.region)
  return (
    <div className={styles.page}>
      <Crumb
        homeHref={createHref(SITES.shop)('home', {}, locale)}
        homeLabel={shell('shell.shop.home')}
        label={shell('shell.shop.breadcrumb')}
        steps={[{ label: block.title }]}
      />
      <div className={styles.head}>
        <h1 className={styles.title}>{block.title}</h1>
        {data.total > 0 && (
          <p className={styles.lede}>
            {block.lede
              ? block.lede.replaceAll('{count}', String(data.total))
              : t('stores.lede', { count: data.total })}
          </p>
        )}
      </div>
      {data.total === 0 ? (
        <p className={styles.empty}>{block.empty ?? t('stores.empty')}</p>
      ) : (
        <>
          <AreaNav
            label={t('stores.areas')}
            areas={sections.map(({ anchor, label }) => ({ anchor, label }))}
          />
          {sections.filter((section) => !section.region).map(draw)}
          {/* Lombok, Ubud, Amed and Canggu one under another, each with two stores side by
              side (the UI/UX revision of 2026-12-07). */}
          {regions.length > 0 ? <div className={styles.regions}>{regions.map(draw)}</div> : null}
        </>
      )}
    </div>
  )
}
