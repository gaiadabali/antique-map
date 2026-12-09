/**
 * The bag page (6.2, 6.6.c; EXPERIENCE-SHOP.md §5): server-rendered lines and totals, a quantity
 * stepper and remove per line, the welcome-code field, and a checkout CTA that stays inert until
 * the bag holds something to buy. Every figure arrived computed by the server
 * (`../server/shop/bag`); the bag has no pin, so it names no fee — only whether the owner's
 * free-delivery threshold is met, or what is still to add (the handoff's Bag). Links never
 * prefetch and the styles are tokens only (DESIGN-SYSTEM.md). Since the redesign of 2026-10-20 it
 * wears the handoff's skeleton: the title, the ruled lines at the left, the summary on the warm
 * band in a 465 px column at the right.
 */
import type { SiteLocale } from '@engine/config/sites'

import type { BagVM } from '../../../server/shop/bag'
import { createHref, SITES } from '@engine/config/sites'
import { Button } from '@engine/ui/button'
import { PrintTile, PrintTileNote } from '@engine/ui/print-tile'
import { productText } from '../product/copy'
import { imageAlt } from '../product/synthetic'
import { CapsLink } from '../ui/caps-link'
import hover from '../ui/hover-line.module.css'
import { bagText } from './copy'
import styles from './bag.module.css'
import summary from './bag-summary.module.css'
import { CodeForm } from './code-form'
import { QtyForm } from './qty-form'

const QTY_MIN = 1
const QTY_MAX = 10
const THUMB_PRINT_RATIO = 4 / 5
const CODE_PROBLEM_KEYS = [
  'codeInvalid.unknown',
  'codeInvalid.expired',
  'codeInvalid.not-started',
  'codeInvalid.usage-limit',
  'codeInvalid.already-used',
  'codeInvalid.minimum-spend',
] as const

export type BagViewProps = {
  readonly bag: BagVM
  readonly locale: SiteLocale
}

export function BagView({ bag, locale }: BagViewProps): React.ReactElement {
  const text = bagText(locale)
  const words = productText(locale)
  const href = createHref(SITES.shop)
  const codeVM = bag.code ?? undefined
  const problemTexts = Object.fromEntries(
    CODE_PROBLEM_KEYS.map((key) => [
      key,
      key === 'codeInvalid.minimum-spend' && codeVM?.problem?.amountText !== undefined
        ? text.shared(key, { amount: codeVM.problem.amountText })
        : text.shared(key),
    ]),
  )
  return (
    <div className={bag.lines.length === 0 ? `${styles.bag} ${styles.bagEmpty}` : styles.bag}>
      <h1 id="bag-title" className={styles.title}>
        {text.shared('cart.title')}
      </h1>

      {bag.lines.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyText}>{text.shared('cart.empty')}</p>
          <div>
            <CapsLink href={href('browse', {}, locale)}>{text.shared('cart.emptyAction')}</CapsLink>
          </div>
        </div>
      ) : (
        <div className={styles.columns}>
          <ul className={styles.lines}>
            {bag.lines.map((line) => (
              <li key={`${line.productId}-${line.variantSku ?? ''}`} className={styles.line}>
                <div className={styles.thumb} aria-hidden={line.image === null ? true : undefined}>
                  {(() => {
                    const picture = (
                      // The handoff's bag card: a 4 : 5 print, framed, hung on a 5 : 7 grey well.
                      <PrintTile ratio={THUMB_PRINT_RATIO}>
                        {line.image !== null ? (
                          <img
                            src={line.image.url}
                            srcSet={line.image.srcSet}
                            sizes="6rem"
                            width={64}
                            height={80}
                            decoding="async"
                            alt={imageAlt(words, {
                              ...line.image,
                              alt: line.image.alt || line.name,
                            })}
                          />
                        ) : (
                          <PrintTileNote>{line.name}</PrintTileNote>
                        )}
                      </PrintTile>
                    )
                    return line.slug !== null ? (
                      <a
                        href={href('product', { slug: line.slug }, locale)}
                        aria-hidden="true"
                        tabIndex={-1}
                      >
                        {picture}
                      </a>
                    ) : (
                      picture
                    )
                  })()}
                </div>
                <div className={styles.lineBody}>
                  <p className={styles.name}>
                    {line.slug !== null ? (
                      <a
                        href={href('product', { slug: line.slug }, locale)}
                        className={`${styles.nameLink} ${hover.text}`}
                      >
                        {line.name}
                      </a>
                    ) : (
                      line.name
                    )}
                  </p>
                  {line.variantLabel !== null && (
                    <p className={styles.variant}>{line.variantLabel}</p>
                  )}
                  {line.status !== 'ok' && (
                    <p className={styles.lineProblem} role="status">
                      {line.status === 'out_of_stock'
                        ? text('bag.lineOutOfStock')
                        : text('bag.lineUnavailable')}
                    </p>
                  )}
                  <QtyForm
                    productId={line.productId}
                    variantSku={line.variantSku}
                    qty={line.qty}
                    max={QTY_MAX}
                    label={text.shared('cart.quantity')}
                    fewerLabel={text('bag.fewer')}
                    moreLabel={text('bag.more')}
                    removeLabel={text('bag.remove')}
                    removeName={text.shared('cart.remove', { title: line.name })}
                    rangeMessage={text('bag.qtyRange', { min: QTY_MIN, max: QTY_MAX })}
                    cappedMessage={text('bag.qtyCapped', { max: QTY_MAX })}
                  />
                </div>
                {line.lineText !== null && <p className={styles.lineTotal}>{line.lineText}</p>}
              </li>
            ))}
          </ul>

          {/* The bag's summary, not a landmark: it sits inside the bag's own named region. */}
          <div className={summary.summary}>
            <dl className={summary.totals}>
              <div className={summary.totalRow}>
                <dt>{text('bag.subtotal')}</dt>
                <dd>{bag.subtotalText}</dd>
              </div>
              {codeVM?.discountText != null && (
                <div className={summary.totalRow}>
                  <dt>{text('bag.discount', { code: codeVM.code })}</dt>
                  <dd>−{codeVM.discountText}</dd>
                </div>
              )}
              {/* Without a discount the total is the subtotal: the handoff shows the one row. */}
              {codeVM?.discountText != null && (
                <div className={[summary.totalRow, summary.grand].join(' ')}>
                  <dt>{text('bag.total')}</dt>
                  <dd>{bag.totalText}</dd>
                </div>
              )}
            </dl>

            {bag.delivery !== null && (
              <p className={summary.deliveryNote}>
                {bag.delivery.kind === 'free'
                  ? text('bag.deliveryFree', { amount: bag.delivery.freeOverText })
                  : text('bag.deliveryShort', { short: bag.delivery.shortText })}
              </p>
            )}

            {bag.refusal !== null && (
              <p className={summary.refusal} role="status">
                {bag.refusal.key === 'cart.empty'
                  ? text.shared('cart.empty')
                  : bag.refusal.key === 'bag.bagProblem'
                    ? text('bag.bagProblem')
                    : bag.refusal.key === 'bag.beyondReach'
                      ? text('bag.beyondReach')
                      : text('bag.deliveryUnavailable')}
              </p>
            )}

            <div className={summary.checkout}>
              {bag.canCheckout ? (
                // An <a>, so the checkout address is a real link (and nothing prefetches it).
                <Button variant="primary" href={href('checkout', {}, locale)}>
                  {text.shared('cart.checkout')}
                </Button>
              ) : (
                <Button variant="primary" disabled>
                  {text.shared('cart.checkout')}
                </Button>
              )}
            </div>

            <div className={summary.more}>
              <CapsLink href={href('browse', {}, locale)}>{text('bag.continue')}</CapsLink>
            </div>

            {/* The welcome code, under the summary's actions. */}
            <div className={summary.codeBlock}>
              <CodeForm
                label={text.shared('cart.codeLabel')}
                applyLabel={text.shared('cart.codeApply')}
                appliedCode={codeVM?.code ?? null}
                problem={
                  codeVM === undefined || codeVM.problem === null
                    ? null
                    : (problemTexts[codeVM.problem.key] ?? null)
                }
                appliedMessage={
                  codeVM === undefined ? null : text('bag.codeApplied', { code: codeVM.code })
                }
                problemTexts={problemTexts}
                unknownMessage={text.shared('codeInvalid.unknown')}
                clearMessage={text('bag.codeCleared')}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
