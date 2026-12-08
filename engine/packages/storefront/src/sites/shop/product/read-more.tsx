'use client'

/**
 * "About this product" in the details' column (the owner's feedback of 2026-12-08: moved up, with
 * "Read more"): a long description shows its first lines and a button that opens the rest; a short
 * one shows whole, with no button. Whether it is long is the server's call (`long`), so the page
 * draws the same on the server and in the browser — no measuring, no shift. The words are props.
 */
import { useId, useState } from 'react'

import styles from './read-more.module.css'

export function ReadMore({
  text,
  long,
  moreLabel,
  lessLabel,
}: {
  readonly text: string
  /** Long enough to fold. */
  readonly long: boolean
  readonly moreLabel: string
  readonly lessLabel: string
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const folded = long && !open
  return (
    <>
      <p id={id} className={folded ? `${styles.text} ${styles.folded}` : styles.text}>
        {text}
      </p>
      {long ? (
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((was) => !was)}
        >
          {open ? lessLabel : moreLabel}
        </button>
      ) : null}
    </>
  )
}
