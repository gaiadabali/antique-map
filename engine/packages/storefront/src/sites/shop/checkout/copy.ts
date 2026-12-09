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
    'Delivery is priced from the distance to your address. You see the total before you pay.',
  'checkout.delivery': 'Delivery',
  'checkout.deliveryFree': 'Free',
  'checkout.deliveryPinFirst': 'Enter your address or a Google Maps link to see the delivery price',
  'checkout.deliveryChecking': 'Checking…',
  'checkout.deliveryStaffQuote':
    'Our team confirms it, usually within 2 hours. You pay nothing until you have seen the final total.',
  'checkout.totalToPay': 'Total to pay',
  'checkout.mapPinRequired': 'Your delivery spot',
  'checkout.pinPasteLink': 'Paste a Google Maps link',
  'checkout.pinSearch': 'Search for an address',
  'checkout.pinLinkUnread':
    'We could not read a place in Indonesia from that link — copy the link again from Google Maps.',
  'checkout.placeholder.name': 'e.g. Ayu Lestari',
  'checkout.placeholder.whatsapp': '+62 812 3456 7890',
  'checkout.placeholder.email': 'you@example.com',
  'checkout.placeholder.address': 'e.g. Jl. Raya Ubud No. 12, Ubud, Gianyar, Bali',
  'checkout.placeholder.notes': 'e.g. White gate next to the warung, Villa Kembang',
  'checkout.placeholder.giftNote': 'e.g. Happy birthday, Wayan!',
  'checkout.osmCredit': 'map data © OpenStreetMap contributors',
  'checkout.locateBy': 'How should we find you?',
  'checkout.locateAddress': 'Address',
  'checkout.locateLink': 'Google Maps link',
  'checkout.addressFinding': 'Finding your address on the map…',
  'checkout.addressFound': 'Found on the map: {place}',
  'checkout.addressNotFound':
    'We could not place that address on the map. Add the area or town, or use a Google Maps link instead.',
  'checkout.notes': 'Notes for the driver (landmark, villa name) — optional',
  'checkout.giftNote': 'Gift note for the parcel (optional)',
  'checkout.backToBag': 'Back to the cart',
  'checkout.placing': 'Placing your order…',
  'checkout.problem.price-changed':
    'The total changed since you last saw it: it is now {total}. Check it before you pay.',
  'checkout.problem.invalid-details': 'Please check the highlighted fields.',
  'checkout.problem.invalid-pin':
    'We need your delivery spot in Indonesia — check the address, or paste a Google Maps link.',
  'checkout.problem.checkout-disabled':
    'Online checkout is switched off for now. Message us on WhatsApp and we will take your order.',
  'checkout.problem.preview-limited':
    'You changed your address many times in a minute, so the delivery price is paused. Wait a minute, then try again.',
  'checkout.problem.no-single-store':
    'No single store can send this whole cart. Remove {items} and try again, or ask us on WhatsApp and we will find a way.',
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
