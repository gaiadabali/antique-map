/**
 * A text with a search's words marked (the owner, 2026-12-09): each match in a `<mark>`, which a
 * screen reader can announce, on the shop's warm band. The visitor's words are only ever text —
 * React escapes them — never markup.
 */
import { markParts } from '../../../server/shop/catalogue/search-hits'
import styles from './highlight.module.css'

export function Highlight({
  text,
  query,
}: {
  readonly text: string
  /** The search's words; none leaves the text as it is. */
  readonly query?: string
}): React.ReactElement {
  if (!query) return <>{text}</>
  return (
    <>
      {markParts(text, query).map((part, index) =>
        part.mark ? (
          <mark key={index} className={styles.mark}>
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </>
  )
}

/** A result's excerpt, its words marked, two lines at most. */
export function Excerpt({
  text,
  query,
}: {
  readonly text: string
  readonly query: string
}): React.ReactElement {
  return (
    <span className={styles.excerpt}>
      <Highlight text={text} query={query} />
    </span>
  )
}
