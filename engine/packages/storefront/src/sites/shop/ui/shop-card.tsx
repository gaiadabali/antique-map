/**
 * The shop's card (the redesign of 2026-10-20, the handoff's Poster Club card): the print framed
 * on the page (the shared `PrintTile`, which the shop's tokens frame and mount), a small white
 * badge at its top left, then its words in 13 px. Every card — a product, a collection, a theme —
 * stands its frame at the foot of a square place and centres its words just under it (the UI/UX
 * revision of 2026-12-07): the name on one line, the price or the count on the next, then a muted
 * line. The whole card is one plain link (no prefetch: a storefront page costs a database read).
 * Every word arrives as a prop.
 */
import type { ReactNode } from 'react'

import { PrintTile, PrintTileNote } from '@engine/ui/print-tile'
import hover from './hover-line.module.css'
import styles from './shop-card.module.css'

type Props = {
  readonly href: string
  /** The print (an image filling the frame), or `null` for the well and the name. */
  readonly picture: ReactNode | null
  /** The print's own width over height (`printRatioOf()`). */
  readonly ratio?: number
  readonly title: string
  /** The name as shown, when it carries marks (a search's words); `title` otherwise. */
  readonly heading?: ReactNode
  /** The line under the name: a price, a count. */
  readonly aside?: ReactNode
  /** The last line, muted. */
  readonly meta?: ReactNode
  /** A word on the well's corner: Sold out, Digital mockup. */
  readonly badge?: string | null
  /** The heading level a listing gives its card names; a plain span by default. */
  readonly as?: 'h2' | 'h3' | 'span'
}

export function ShopCard({
  href,
  picture,
  ratio,
  title,
  heading,
  aside,
  meta,
  badge,
  as = 'span',
}: Props) {
  const Title = as
  return (
    <a href={href} className={styles.card}>
      <span className={styles.well}>
        {badge ? <span className={styles.badge}>{badge}</span> : null}
        <PrintTile ratio={ratio}>{picture ?? <PrintTileNote>{title}</PrintTileNote>}</PrintTile>
      </span>
      <span className={styles.info}>
        <Title className={styles.title}>
          {/* under the pointer, the header's line, under each line of the name (`./hover-line`) */}
          <span className={hover.text}>{heading ?? title}</span>
        </Title>
        {aside !== undefined && <span className={styles.aside}>{aside}</span>}
        {meta !== undefined && <span className={styles.meta}>{meta}</span>}
      </span>
    </a>
  )
}
