/**
 * The checkout's words (6.3.a): the keys and neutral defaults here, the values in the shop's
 * lexicon files (`../lexicon/{en,id}.json`, CONVENTIONS.md §6). The shared keys the checkout
 * borrows (`cart.*`, `bag.*`, `checkout.*`, `codeInvalid.*`) come from the app's lexicon
 * (`@/messages/keys`) — only the keys this page adds by itself live here.
 */
import { createMessages, defineMessages, type PluralBase } from '@engine/i18n'
import type { SiteLocale } from '@engine/config/sites'

import { lexiconMessages, type LexiconMessageKey } from '../../../messages/keys'
import { SITE_COPY } from '../../../shell/copy'
import { BAG_KEYS } from '../bag/copy'

export const CHECKOUT_KEYS = defineMessages({
  'checkout.reviewTitle': 'Your order',
  'checkout.contactTitle': 'Contact',
  'checkout.deliveryTitle': 'Delivery',
  'checkout.itemsTotal': 'Items total',
  'checkout.deliveryConfirmedNote':
    'Delivery is priced from the distance to your pin. You see the total before you pay.',
  'checkout.delivery': 'Delivery',
  'checkout.deliveryFree': 'Free',
  'checkout.deliveryPinFirst': 'Pin your spot to see the delivery price',
  'checkout.deliveryChecking': 'Checking…',
  'checkout.deliveryStaffQuote':
    'Our team confirms it, usually within 2 hours. You pay nothing until you have seen the final total.',
  'checkout.totalToPay': 'Total to pay',
  'checkout.mapPinRequired': 'Pin your delivery spot on the map',
  'checkout.pinLatLng': 'Or type latitude and longitude',
  'checkout.pinUseLocation': 'Use my location',
  'checkout.pinPasteLink': 'Or paste a Google Maps link',
  'checkout.pinLatitude': 'Latitude',
  'checkout.pinLongitude': 'Longitude',
  'checkout.pinSearch': 'Search for an address',
  'checkout.pinLinkUnread':
    'We could not read a place in Indonesia from that link — copy the link again, or type the latitude and longitude.',
  'checkout.pinLocationDenied':
    'Your location could not be read — allow location for this site, or paste a Google Maps link.',
  'checkout.pinMapUnavailable':
    'The map is not available yet — use your location or paste a Google Maps link.',
  'checkout.notes': 'Notes for the driver (landmark, villa name) — optional',
  'checkout.giftNote': 'Gift note for the parcel (optional)',
  'checkout.backToBag': 'Back to the bag',
  'checkout.placing': 'Placing your order…',
  'checkout.problem.price-changed':
    'The total changed since you last saw it: it is now {total}. Check it before you pay.',
  'checkout.problem.invalid-details': 'Please check the highlighted fields.',
  'checkout.problem.invalid-pin':
    'We need your delivery spot in Indonesia — use your location, paste a Google Maps link, or type the latitude and longitude.',
  'checkout.problem.checkout-disabled':
    'Online checkout is switched off for now. Message us on WhatsApp and we will take your order.',
  'checkout.problem.preview-limited':
    'You moved the pin many times in a minute, so the delivery price is paused. Wait a minute, then drop the pin again.',
  'checkout.problem.no-single-store':
    'No single store can send this whole bag. Remove {items} and try again, or ask us on WhatsApp and we will find a way.',
  'checkout.problem.out-of-stock':
    'Just sold out: {items}. Remove them to continue, or ask us on WhatsApp.',
  'checkout.problem.busy':
    'Many people are checking out right now. Nothing was charged or held — please try again in a moment.',
  'checkout.problem.rate-limited':
    'You have placed several orders in a short time, so checkout is paused for a while. Nothing was charged. Please try again later, or message us on WhatsApp and we will take your order.',
  'checkout.problem.outside-indonesia':
    'We deliver within Indonesia only, for now. Message us on WhatsApp and we will find a way.',
})

export type CheckoutMessageKey = keyof typeof CHECKOUT_KEYS

/**
 * The checkout's words: this module's own keys and the shared lexicon's (`bag.*`, `cart.*`,
 * `checkout.*`, `codeInvalid.*`, `action.*`). `(string & {})` keeps literal keys checked while
 * letting a refusal's key arrive as a plain string.
 */
export type CheckoutText = {
  (
    key: CheckoutMessageKey | PluralBase<CheckoutMessageKey> | LexiconMessageKey | (string & {}),
    params?: Record<string, string | number>,
  ): string
}

/** The shop's checkout words for one locale: this module's keys, the bag's, and the shared lexicon's. */
export function checkoutText(locale: SiteLocale): CheckoutText {
  // The bag's keys (`bag.beyondReach`, `bag.subtotal`, …) join the defaults so a refusal can reuse
  // the bag page's exact words for the same reason.
  const mine = createMessages({
    defaults: { ...CHECKOUT_KEYS, ...BAG_KEYS },
    locale,
    defaultLocale: 'en',
    copy: SITE_COPY.shop,
  })
  const shared = lexiconMessages('shop', locale)
  const mineT = mine.t.bind(mine)
  const sharedT = shared.t.bind(shared)
  return ((key: string, params?: Record<string, string | number>) =>
    key in BAG_KEYS || key in CHECKOUT_KEYS
      ? mineT(key as keyof typeof CHECKOUT_KEYS, params)
      : sharedT(key as LexiconMessageKey, params)) as CheckoutText
}
