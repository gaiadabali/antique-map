/**
 * The same-day delivery promise (TASKS.md 28.2; the owner's feedback of 2026-11-19, F9): "Free
 * Same Day Delivery in Bali*" with its small print, on the home, the shop pages and each product's
 * page (the feedback's "Shop pages" are the product page's points) while the owner has it on
 * (`site-settings.shop.promo`). It promises; it changes no price — the free delivery above an
 * amount is the delivery's own setting, applied by checkout on the server.
 *
 * Whether an order placed now still makes today's delivery — a weekday (when the owner says so)
 * before the cut-off, in the shop's time zone — is judged per request, here, never inside a cache
 * entry; while it does, a line says by when.
 */
import type { SiteLocale } from '@engine/config/sites'

import { loadStorefrontSettings } from '../../../server/shop/settings/storefront'
import { sectionsText } from './copy'
import { colourProps } from '../ui/colour-props'
import styles from './sections.module.css'

/** True while an order placed at `now` is still delivered the same day. */
export function sameDayOpen(
  now: Date,
  rule: { readonly cutoff: string; readonly timeZone: string; readonly weekdaysOnly: boolean },
): boolean {
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: rule.timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now)
  } catch {
    return false
  }
  const part = (type: string) => parts.find((each) => each.type === type)?.value ?? ''
  if (rule.weekdaysOnly && ['Sat', 'Sun'].includes(part('weekday'))) return false
  return `${part('hour')}:${part('minute')}` < rule.cutoff
}

/**
 * The cut-off as the locale writes a time: "15:30" in English, "15.30" in Indonesian — the way the
 * owner's own condition text writes it, so the banner never shows one time two ways.
 */
export function clockOf(cutoff: string, locale: SiteLocale): string {
  return locale === 'id' ? cutoff.replace(':', '.') : cutoff
}

export async function PromoBanner({ locale }: { readonly locale: SiteLocale }) {
  let settings
  try {
    settings = (await loadStorefrontSettings(locale)).promo
  } catch {
    return null
  }
  if (!settings.enabled) return null
  const t = sectionsText(locale)
  const open = sameDayOpen(new Date(), settings)
  return (
    <section
      className={styles.promo}
      aria-label={t('promo.label')}
      {...colourProps(settings.background, '--promo-background')}
    >
      <p className={styles.promoText}>{settings.text}</p>
      <p className={styles.promoNote}>
        {settings.condition}
        {open ? <> {t('promo.today', { time: clockOf(settings.cutoff, locale) })}</> : null}
      </p>
    </section>
  )
}
