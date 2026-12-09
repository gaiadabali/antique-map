'use client'

/**
 * The product page's gallery (the redesign of 2026-10-20, the handoff's King & McGaw gallery): one
 * view at a time on a white stage, the other views as small buttons centred under the picture. A
 * click on the picture opens it large in a dialog (Escape, the close button or the backdrop close
 * it, and focus goes back to the picture) — no separate Enlarge button (the owner's feedback of
 * 2026-12-08). With more than one view the stage is a row the buyer swipes (scroll snap, so a
 * finger, a trackpad or the arrows move it), and the thumbnails follow it; enlarged, the pictures
 * swipe the same way (the owner, 2026-12-08 and 12-09). The pictures are rendered on the server and
 * handed in; this part only chooses which one shows. Every word is a prop.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { Dialog } from '@engine/ui/dialog'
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
  /** The picture's accessible name as a button ("Enlarge"). */
  readonly enlargeLabel: string
  readonly dialogTitle: string
  /** The line under the enlarged picture (the product's name). */
  readonly caption: string
  readonly closeLabel: string
  readonly viewsLabel: string
  readonly previousLabel: string
  readonly nextLabel: string
}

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
  const track = useRef<HTMLDivElement>(null)
  const dialogTrack = useRef<HTMLDivElement>(null)
  const view = views[at]
  const many = views.length > 1
  const atRef = useRef(0)
  useEffect(() => {
    atRef.current = at
  }, [at])

  // A turned phone or a resized window changes a slide's width: put the shown view back in place.
  // The dialog's row counts too: it is 0 px wide while closed and takes its width when it opens.
  useEffect(() => {
    if (!many) return
    const rows = [track.current, dialogTrack.current].filter((row) => row !== null)
    const observer = new ResizeObserver(() => {
      for (const row of rows)
        row.scrollTo({ left: atRef.current * row.clientWidth, behavior: 'instant' })
    })
    for (const row of rows) observer.observe(row)
    return () => observer.disconnect()
  }, [many])

  // Opening the dialog shows the view the stage shows; leaving it, the stage shows the one the
  // dialog was left on.
  useEffect(() => {
    const row = open ? dialogTrack.current : track.current
    if (row) row.scrollTo({ left: atRef.current * row.clientWidth, behavior: 'instant' })
  }, [open])

  /** Slides a row to a view (an arrow or a thumbnail); the scroll handler then marks it. */
  const go = (index: number, row: HTMLDivElement | null = track.current) => {
    const next = Math.max(0, Math.min(views.length - 1, index))
    if (row) row.scrollTo({ left: next * row.clientWidth, behavior: 'smooth' })
    setAt(next)
  }
  const onScroll = (row: HTMLDivElement | null) => {
    if (!row || row.clientWidth === 0) return
    const index = Math.round(row.scrollLeft / row.clientWidth)
    if (index !== at && index >= 0 && index < views.length) setAt(index)
  }
  const arrows = (row: () => HTMLDivElement | null) => (
    <>
      <button
        type="button"
        className={`${styles.arrow} ${styles.previous}`}
        aria-label={previousLabel}
        disabled={at === 0}
        onClick={() => go(at - 1, row())}
      >
        <span aria-hidden="true">‹</span>
      </button>
      <button
        type="button"
        className={`${styles.arrow} ${styles.next}`}
        aria-label={nextLabel}
        disabled={at === views.length - 1}
        onClick={() => go(at + 1, row())}
      >
        <span aria-hidden="true">›</span>
      </button>
    </>
  )

  return (
    <div className={styles.gallery} data-many={many || undefined}>
      <div className={styles.stage}>
        {views.length === 0 ? (
          empty
        ) : (
          <div
            ref={track}
            className={styles.track}
            onScroll={many ? () => onScroll(track.current) : undefined}
          >
            {views.map((each, index) => (
              <div key={index} className={styles.slide} aria-hidden={index !== at || undefined}>
                {each.stage}
                <button
                  type="button"
                  className={styles.zoom}
                  aria-label={enlargeLabel}
                  aria-haspopup="dialog"
                  tabIndex={index === at ? 0 : -1}
                  onClick={() => setOpen(true)}
                />
              </div>
            ))}
          </div>
        )}
        {many ? arrows(() => track.current) : null}
      </div>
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
                onClick={() => go(index)}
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
            <div
              ref={dialogTrack}
              className={styles.dialogTrack}
              // Focusable, so the keyboard's arrows scroll it too (axe: scrollable-region-focusable).
              tabIndex={many ? 0 : undefined}
              role={many ? 'group' : undefined}
              aria-label={many ? viewsLabel : undefined}
              onScroll={many ? () => onScroll(dialogTrack.current) : undefined}
            >
              {views.map((each, index) => (
                <div
                  key={index}
                  className={styles.dialogSlide}
                  aria-hidden={index !== at || undefined}
                >
                  <div className={styles.large}>{each.large}</div>
                </div>
              ))}
            </div>
            {many ? arrows(() => dialogTrack.current) : null}
          </div>
          <p className={styles.caption}>{caption}</p>
          {view.note ? <p className={styles.captionNote}>{view.note}</p> : null}
        </Dialog>
      ) : null}
    </div>
  )
}
