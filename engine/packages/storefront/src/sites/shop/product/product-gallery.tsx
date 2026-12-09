'use client'

/**
 * The product page's gallery (the redesign of 2026-10-20, the handoff's King & McGaw gallery; the
 * UI/UX revisions of 2026-12-07 and 2026-12-08): the views side by side in a track that shows one
 * at a time and slides from one to the next as the rails do (`../ui/rail`), by a swipe, an arrow at
 * either side of the stage, a node under it or a view's small button — smoothly, or at once for a
 * visitor who asks for less motion. The view in the track is itself the button that opens it large
 * in a dialog — a small enlarge icon in its corner says so, with no word — and the views out of
 * sight are inert. Escape, the close button or the backdrop close the dialog, and focus goes back
 * to the stage. Enlarged, the views slide the same way in the dialog — a swipe or the arrows — and
 * the stage is left on the view the dialog was left on (the owner, 2026-12-09). The pictures are
 * rendered on the server and handed in; this part only moves the tracks and reads where they stand.
 * Every word is a prop.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { Dialog } from '@engine/ui/dialog'
import { Nodes } from '../ui/nodes'
import styles from './product-gallery.module.css'
import lightbox from './product-lightbox.module.css'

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

const enlarge = (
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
  const track = useRef<HTMLDivElement>(null)
  const dialogTrack = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)
  const view = views[at]
  const many = views.length > 1

  // Where the track stands, read as it moves: one view is one track's width.
  useEffect(() => {
    const element = open ? dialogTrack.current : track.current
    if (!element || !many) return
    let frame = 0
    const read = () => {
      frame = 0
      const width = element.clientWidth
      if (width > 0) setAt(Math.min(views.length - 1, Math.round(element.scrollLeft / width)))
    }
    const later = () => {
      if (frame === 0) frame = requestAnimationFrame(read)
    }
    element.addEventListener('scroll', later, { passive: true })
    return () => {
      element.removeEventListener('scroll', later)
      if (frame !== 0) cancelAnimationFrame(frame)
    }
  }, [many, views.length, open])

  // Opening the dialog shows the stage's view; closing it leaves the stage on the dialog's. The
  // dialog's track has its width only once it is open, so the move waits a frame.
  const atRef = useRef(at)
  useEffect(() => {
    atRef.current = at
  }, [at])
  useEffect(() => {
    if (!many) return
    const frame = requestAnimationFrame(() => {
      const element = open ? dialogTrack.current : track.current
      if (element) element.scrollTo({ left: atRef.current * element.clientWidth, behavior: 'auto' })
    })
    return () => cancelAnimationFrame(frame)
  }, [open, many])

  const show = (index: number) => {
    const element = open ? dialogTrack.current : track.current
    if (!element) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollTo({ left: index * element.clientWidth, behavior: still ? 'auto' : 'smooth' })
  }
  // The arrows go round: past the last view, the track slides back to the first.
  const step = (by: 1 | -1) => show((at + by + views.length) % views.length)

  const arrows = (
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
  )

  return (
    <div className={styles.gallery}>
      <div className={styles.stageRow} data-many={many || undefined}>
        {views.length > 0 ? (
          <div ref={track} className={styles.track}>
            {views.map((each, index) => (
              <button
                key={index}
                type="button"
                className={styles.stage}
                aria-label={enlargeLabel}
                aria-haspopup="dialog"
                inert={index !== at}
                onClick={() => setOpen(true)}
              >
                {each.stage}
                {enlarge}
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.stage}>{empty}</div>
        )}
        {many && arrows}
      </div>
      {many && (
        <div className={styles.nodes}>
          <Nodes count={views.length} at={at} onPick={show} />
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
                onClick={() => show(index)}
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
            {many ? (
              <div className={lightbox.dialogRow}>
                <div
                  ref={dialogTrack}
                  className={styles.track}
                  // Focusable, so the keyboard's arrows scroll it too (axe: scrollable-region-focusable).
                  tabIndex={0}
                  role="group"
                  aria-label={viewsLabel}
                >
                  {views.map((each, index) => (
                    <div key={index} className={lightbox.dialogSlide} inert={index !== at}>
                      <div className={styles.large}>{each.large}</div>
                    </div>
                  ))}
                </div>
                {arrows}
              </div>
            ) : (
              <div className={styles.large}>{view.large}</div>
            )}
          </div>
          <p className={styles.caption}>{caption}</p>
          {view.note ? <p className={styles.captionNote}>{view.note}</p> : null}
        </Dialog>
      ) : null}
    </div>
  )
}
