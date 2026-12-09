/**
 * A rail's place while its read streams: the title, four empty wells and their caption lines, so
 * nothing below moves when the cards arrive — the cards' own square place and two short lines,
 * centred (`./shop-card`); a `paged` one shows one well on a phone and keeps its nodes' row. Hidden
 * from assistive technology.
 */
import { PrintTile } from '@engine/ui/print-tile'
import { Skeleton } from '@engine/ui/skeleton'
import styles from './rail.module.css'
import card from './shop-card.module.css'

export function RailSkeleton({
  title,
  flush,
  paged,
}: {
  readonly title: string
  readonly flush?: boolean
  readonly paged?: boolean
}) {
  return (
    <div className={styles.section} data-flush={flush || undefined} aria-hidden="true">
      <div className={styles.head}>
        <p className={styles.title}>{title}</p>
      </div>
      <div className={styles.track} data-paged={paged || undefined}>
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
      {paged ? <div className={styles.nodes} /> : null}
    </div>
  )
}
