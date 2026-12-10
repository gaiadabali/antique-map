/**
 * Numbered steps (the shop home's "how a print is made", the redesign of 2026-10-20, the handoff's
 * Poster Club USP band): a full-bleed warm band, the title centred above the steps. Since the UI/UX
 * revisions of 2026-12-07 ("the client wants a visual", then "horizontal, the title and short
 * description under the asset, centred"), the steps stand side by side, each a picture with its
 * numeral, title and words centred under it; on a phone one under another. The words are the
 * page's `steps` block.
 *
 * A step shows the editor's picture when one is set (the owner, 2026-12-10); else the home's
 * stand-ins, as in the story and the originals sections: every step but the last shows one of the
 * gallery's originals (`OriginalPrint`, the antique a print is made from), the last one of the shop's
 * framed prints (`FeaturedPrint`) — from the original to a print on the wall. Decorative: the words
 * carry the step.
 */
import type { StepsVM } from '../../../server/shop/pages/blocks'
import { FeaturedPrint } from './featured-print'
import { OriginalPrint } from './original-print'
import styles from './process.module.css'

/**
 * Where the band's pictures start: past the originals (0–1) and the prints (1–2) the home's other
 * sections show. Every step takes the next one, the last step's print included, so no two pictures
 * repeat — also where an original falls back to the print at its own place.
 */
const FIRST = 3

const SIZES = '(max-width: 47.999rem) 18rem, 30vw'

export function Process({
  locale,
  block,
}: {
  readonly locale: 'en' | 'id'
  readonly block: StepsVM
}) {
  const titleId = `steps-${block.id}`
  const last = block.steps.length - 1
  return (
    <section id={block.anchor ?? undefined} className={styles.band} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {block.title}
      </h2>
      <ol className={styles.steps}>
        {block.steps.map((step, at) => (
          <li key={`${at}-${step.title}`} className={styles.step}>
            <div className={styles.picture} aria-hidden="true">
              {step.image ? (
                <FeaturedPrint
                  locale={locale}
                  index={FIRST + at}
                  chosen={step.image}
                  sizes={SIZES}
                  className={styles.tile}
                />
              ) : at < last ? (
                <OriginalPrint
                  locale={locale}
                  index={FIRST + at}
                  sizes={SIZES}
                  className={styles.tile}
                />
              ) : (
                <FeaturedPrint
                  locale={locale}
                  index={FIRST + at}
                  sizes={SIZES}
                  className={styles.tile}
                />
              )}
            </div>
            <span className={styles.numeral} aria-hidden="true">
              {String(at + 1).padStart(2, '0')}
            </span>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            {step.body ? <p className={styles.stepBody}>{step.body}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  )
}
