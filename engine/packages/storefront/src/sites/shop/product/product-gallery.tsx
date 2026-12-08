'use client'

/**
 * The product page's gallery (the redesign of 2026-10-20, the handoff's King & McGaw gallery; the
 * UI/UX revision of 2026-12-07): one view at a time on a white stage, which is itself the button
 * that opens it large in a dialog — a small enlarge icon in its corner says so, with no word — and,
 * when there are more views, an arrow at either side of the stage to step through them and the
 * views as small buttons centred under it; on a phone a node for each view sits between the two
 * (the UI/UX revision of 2026-12-08). Escape, the close button or the backdrop close the
 * dialog, and focus goes back to the stage. The pictures are rendered on the server and handed in;
 * this part only chooses which one shows. Every word is a prop.
 */
import { useState, type ReactNode } from 'react'

import { Dialog } from '@engine/ui/dialog'
import { Nodes } from '../ui/nodes'
import styles from './product-gallery.module.css'

export type GalleryView = {
  /** The view on the stage (a framed `PrintTile`). */
  readonly stage: ReactNode
  /** The same view, small, for its button. */
  readonly thumb: ReactNode
  /** The same view, large, for the dialog. */
  readonly large: ReactNode
  /** A synthetic image's label, shown under the stage; `null` for a photograph. */
  readonly note: string | null
  /** The button's accessible name ("View 2"). */
  readonly label: string
}

type Props = {
  readonly views: readonly GalleryView[]
  /** The stage when there is no picture at all. */
  readonly empty: ReactNode
  /** The stage's accessible name, as a button that enlarges the view ("Enlarge"). */
  readonly enlargeLabel: string
  readonly dialogTitle: string
  /** The line under the enlarged picture (the product's name). */
  readonly caption: string
  readonly closeLabel: string
  readonly viewsLabel: string
  readonly previousLabel: string
  readonly nextLabel: string
}

const arrow = (path: string) => (
  <svg viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={path} />
  </svg>
)

export function ProductGallery({
  views,
  empty,
  enlargeLabel,
  dialogTitle,
  caption,
  closeLabel,
  viewsLabel,
  previousLabel,
  nextLabel,
}: Props) {
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)
  const view = views[at]
  const many = views.length > 1
  // The arrows go round: past the last view, the first again.
  const step = (by: 1 | -1) => setAt((now) => (now + by + views.length) % views.length)
  return (
    <div className={styles.gallery}>
      <div className={styles.stageRow} data-many={many || undefined}>
        {view ? (
          <button
            type="button"
            className={styles.stage}
            aria-label={enlargeLabel}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            {view.stage}
            <span className={styles.zoom} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            </span>
          </button>
        ) : (
          <div className={styles.stage}>{empty}</div>
        )}
        {many && (
          <>
            <button
              type="button"
              className={`${styles.arrow} ${styles.previous}`}
              aria-label={previousLabel}
              onClick={() => step(-1)}
            >
              {arrow('M7 1 1 7l6 6')}
            </button>
            <button
              type="button"
              className={`${styles.arrow} ${styles.next}`}
              aria-label={nextLabel}
              onClick={() => step(1)}
            >
              {arrow('m1 1 6 6-6 6')}
            </button>
          </>
        )}
      </div>
      {many && (
        <div className={styles.nodes}>
          <Nodes count={views.length} at={at} onPick={setAt} />
        </div>
      )}
      {view?.note ? <span className={styles.note}>{view.note}</span> : null}
      {many && (
        <ul className={styles.thumbs} aria-label={viewsLabel}>
          {views.map((each, index) => (
            <li key={index}>
              <button
                type="button"
                className={styles.thumb}
                aria-label={each.label}
                aria-pressed={index === at}
                onClick={() => setAt(index)}
              >
                {each.thumb}
              </button>
              {each.note ? <span className={styles.thumbNote}>{each.note}</span> : null}
            </li>
          ))}
        </ul>
      )}
      {view ? (
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title={dialogTitle}
          closeLabel={closeLabel}
          variant="lightbox"
        >
          <div className={styles.frame}>
            <div className={styles.large}>{view.large}</div>
          </div>
          <p className={styles.caption}>{caption}</p>
          {view.note ? <p className={styles.captionNote}>{view.note}</p> : null}
        </Dialog>
      ) : null}
    </div>
  )
}
