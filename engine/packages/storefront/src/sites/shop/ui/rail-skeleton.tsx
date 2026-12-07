/**
 * A rail's place while its read streams: the title, four empty wells and their caption lines, so
 * nothing below moves when the cards arrive — the cards' own square place and two short lines,
 * centred (`./shop-card`). Hidden from assistive technology.
 */
import { PrintTile } from '@engine/ui/print-tile'
import { Skeleton } from '@engine/ui/skeleton'
import styles from './rail.module.css'
import card from './shop-card.module.css'

export function RailSkeleton({
  title,
  flush,
}: {
  readonly title: string
  readonly flush?: boolean
}) {
  return (
    <div className={styles.section} data-flush={flush || undefined} aria-hidden="true">
      <div className={styles.head}>
        <p className={styles.title}>{title}</p>
      </div>
      <ul className={styles.rail}>
        {[0, 1, 2, 3].map((at) => (
          <li key={at}>
            <span className={card.well}>
              <PrintTile>
                <span />
              </PrintTile>
            </span>
            <span className={`${card.info} ${card.lines}`}>
              <Skeleton width="60%" height="1rem" />
              <Skeleton width="30%" height="1rem" />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
