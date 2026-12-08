/**
 * A rail of cards (the handoff's Poster Club carousel): the section's title at the left, two small
 * arrows at the right on a desktop, four cards in view that snap card by card, and a link centred
 * under them. On a phone the cards are narrower, the next one peeks and a swipe moves the rail; the
 * arrows step it by one card. A Server Component with no client code of its own: the arrows carry
 * data attributes and the header's one delegated listener (`./rail-steps`) does the scrolling.
 * A `paged` rail (the product page's, the UI/UX revision of 2026-12-08) shows one card at a time
 * on a phone, an arrow at either side of its picture and a node for each card under it
 * (`./rail-nodes`, its only client part); on a desktop it is the four-card rail with the arrows in
 * its head, and its nodes under it too.
 * Every word arrives as a prop.
 */
import { Children, type ReactNode } from 'react'

import styles from './rail.module.css'
import { RAIL_FOR_ATTRIBUTE, RAIL_STEP_ATTRIBUTE } from './rail-attributes'
import { RailNodes } from './rail-nodes'

type Props = {
  readonly id: string
  readonly title: string
  readonly previousLabel: string
  readonly nextLabel: string
  readonly children: ReactNode
  /** The link under the rail (a `CapsLink`). */
  readonly more?: ReactNode
  /** No top padding: the rail follows another without a second gap. */
  readonly flush?: boolean
  /** On a phone, one card at a time with an arrow at either side and nodes under it. */
  readonly paged?: boolean
}

export function Rail({ id, title, previousLabel, nextLabel, children, more, flush, paged }: Props) {
  const listId = `${id}-list`
  const count = Children.toArray(children).length
  const arrow = (direction: '-1' | '1', label: string, path: string, className?: string) => (
    <button
      type="button"
      className={className}
      aria-label={label}
      {...{ [RAIL_STEP_ATTRIBUTE]: direction, [RAIL_FOR_ATTRIBUTE]: listId }}
    >
      <svg
        viewBox="0 0 8 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </button>
  )
  return (
    <section className={styles.section} data-flush={flush || undefined} aria-labelledby={id}>
      <div className={styles.head}>
        <h2 id={id} className={styles.title}>
          {title}
        </h2>
        <div className={styles.arrows}>
          {arrow('-1', previousLabel, 'M7 1 1 7l6 6')}
          {arrow('1', nextLabel, 'm1 1 6 6-6 6')}
        </div>
      </div>
      <div className={styles.track} data-paged={paged || undefined}>
        {/* before the list, so a keyboard meets the arrows first, as the desktop's in the head */}
        {paged && count > 1 ? (
          <div className={styles.sides}>
            {arrow('-1', previousLabel, 'M7 1 1 7l6 6', styles.sidePrevious)}
            {arrow('1', nextLabel, 'm1 1 6 6-6 6', styles.sideNext)}
          </div>
        ) : null}
        <ul id={listId} className={styles.rail}>
          {Children.map(children, (child) => (child ? <li>{child}</li> : null))}
        </ul>
      </div>
      {paged && count > 1 ? (
        <RailNodes listId={listId} count={count} className={styles.nodes} />
      ) : null}
      {more ? <div className={styles.more}>{more}</div> : null}
    </section>
  )
}
