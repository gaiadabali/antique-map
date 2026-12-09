/**
 * A row of nodes under a carousel (the UI/UX revision of 2026-12-08): one small ring for each view,
 * the one in view filled, as the shop panel's sort rings; tapping a node shows its view. A pointer's
 * shortcut only: the carousel's arrows, its list or its views' buttons are what a keyboard and a
 * screen reader use, so the row is hidden from assistive technology and out of the tab order.
 */
import styles from './nodes.module.css'

type Props = {
  readonly count: number
  /** The view in view (0 the first). */
  readonly at: number
  readonly onPick: (index: number) => void
  readonly className?: string
}

export function Nodes({ count, at, onPick, className }: Props) {
  return (
    <div className={[styles.nodes, className].filter(Boolean).join(' ')} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <button
          key={index}
          type="button"
          tabIndex={-1}
          className={styles.node}
          data-current={index === at || undefined}
          onClick={() => onPick(index)}
        />
      ))}
    </div>
  )
}
