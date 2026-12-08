'use client'

/**
 * The checkout form (TASKS.md 6.3.a, 6.6.c; COMMERCE.md §3): contact, address, the pin and the
 * notes, posting to the submit server action — a plain form, so it works without JavaScript too
 * (the pin needs it: without a key the fallback parses the pasted link or typed coordinates
 * through `/api/x/geocode`). The pin picks the sending store, and its distance the delivery fee
 * (the plan's K2, TASKS.md 27.3): `DeliveryPreview` shows the server's fee and the total to pay
 * once the pin is set — past the last band, that staff will confirm the fee. The pay button echoes
 * back, as `expectedTotalIdr`, the total shown last (written to its hidden field through a ref,
 * like the pin), which `createOrder` only compares — a stale one is `price_changed`, never a price.
 * A `price_changed` refusal names the server's total and hands it back (`SubmitState`), so the next
 * press of Pay goes through even when the preview never arrived; any refusal keeps the total shown.
 *
 * The pin's lat/lng hidden fields are read with `FormData` on submit and never reset once set:
 * they carry a plain string `value` from a ref, not a React-controlled one, so a pin a visitor set
 * before hydration finished survives it (6.6.c — found on staging by 7.4).
 *
 * A refusal of any kind (out of stock, invalid details, price changed, …) runs through
 * `useActionState`, and React 19 resets the `<form>`'s uncontrolled fields once the action
 * settles — wiping every word the buyer typed (6-followup-4 #3, found on staging by 7.4). The
 * server action echoes back what it received (`SubmitState.values`, never a price); this form
 * keeps a `submissionId` that only changes once a *new* refusal state arrives, and uses it as each
 * field's `key` so React mounts fresh nodes with the echoed `defaultValue` instead of the native
 * reset's blank one — the pin is restored from the echoed lat/lng the same way. A `startTransition`
 * submit was the other option the ticket offered; this one was simpler to keep the form
 * uncontrolled (6.6.c) while still reusing `useActionState`'s pending flag for the button.
 */
import { useActionState, useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@engine/ui/button'
import { FormMessage } from '@engine/ui/form-message'
import { Input } from '@engine/ui/input'
import { Textarea } from '@engine/ui/textarea'
import { submitOrderAction, type SubmitState } from '../../../server/shop/checkout/actions'
import styles from './checkout.module.css'
import { DeliveryPreview, type DeliveryPreviewLabels } from './delivery-preview'
import { LocateDelivery } from './locate-delivery'
import type { Pin } from './pin-picker'

export type CheckoutFormLabels = {
  readonly contactTitle: string
  readonly fullName: string
  readonly fullNameHint: string
  readonly whatsapp: string
  readonly whatsappHint: string
  readonly email: string
  readonly deliveryTitle: string
  readonly address: string
  readonly notes: string
  readonly giftNote: string
  readonly mapPinRequired: string
  readonly pinPasteLink: string
  readonly pinSearch: string
  readonly pinLinkUnread: string
  readonly locateBy: string
  readonly locateAddress: string
  readonly locateLink: string
  readonly addressFinding: string
  readonly addressFound: string
  readonly addressNotFound: string
  readonly addressNoSearch: string
  readonly continueToPayment: string
  readonly placing: string
  readonly invalidDetails: string
  readonly invalidPin: string
  readonly preview: DeliveryPreviewLabels
}

export type CheckoutFormProps = {
  readonly locale: 'en' | 'id'
  readonly labels: CheckoutFormLabels
  /** `GOOGLE_MAPS_BROWSER_KEY`, read on the server; `null` in dev and CI. */
  readonly browserKey: string | null
  /** The items total the review rendered, before a pin has been quoted. */
  readonly expectedTotalIdr: number
  /** Rendering only: lets a test show a refusal state without actually running the action. */
  readonly initialState?: SubmitState | null
}

type FieldName =
  'contact.name' | 'contact.whatsapp' | 'contact.email' | 'delivery.address' | 'delivery.pin'

export function CheckoutForm({
  locale,
  labels,
  browserKey,
  expectedTotalIdr,
  initialState = null,
}: CheckoutFormProps): React.ReactElement {
  const [state, submit, pendingSubmit] = useActionState(submitOrderAction, initialState)
  const [pin, setPin] = useState<Pin | null>(
    initialState !== null && initialState.values.lat !== null && initialState.values.lng !== null
      ? { lat: initialState.values.lat, lng: initialState.values.lng }
      : null,
  )
  const [address, setAddress] = useState<string | null>(null)
  const latRef = useRef<HTMLInputElement | null>(null)
  const lngRef = useRef<HTMLInputElement | null>(null)
  const totalRef = useRef<HTMLInputElement | null>(null)
  // The total shown last, kept apart from the DOM: a refusal remounts the hidden field (below), and
  // it must come back with this, not the items-only total the review rendered.
  const shownTotal = useRef(initialState?.expectedTotalIdr ?? expectedTotalIdr)
  const onTotal = useCallback((totalIdr: number) => {
    shownTotal.current = totalIdr
    if (totalRef.current) totalRef.current.value = String(totalIdr)
  }, [])

  // The pin's hidden fields are never React-`value`-controlled: hydration would otherwise snap a
  // visitor-set pin back to blank. `onPin` writes the DOM directly instead (6.6.c).
  const onPin = useCallback((next: Pin | null, nextAddress: string | null) => {
    setPin(next)
    setAddress(nextAddress)
    if (latRef.current) latRef.current.value = next === null ? '' : String(next.lat)
    if (lngRef.current) lngRef.current.value = next === null ? '' : String(next.lng)
  }, [])

  // One id per *new* refusal state — not per render — used as every field's `key` so a refusal
  // remounts them with the echoed `defaultValue` instead of the form reset's blank one.
  const lastState = useRef(state)
  const submissionCount = useRef(0)
  const [submissionId, setSubmissionId] = useState(0)
  useEffect(() => {
    if (state === lastState.current) return
    lastState.current = state
    // After `price_changed` the message names the server's total; Pay now echoes that one.
    if (state?.expectedTotalIdr !== undefined) shownTotal.current = state.expectedTotalIdr
    submissionCount.current += 1
    setSubmissionId(submissionCount.current)
    if (state !== null && state.values.lat !== null && state.values.lng !== null) {
      setPin({ lat: state.values.lat, lng: state.values.lng })
    }
  }, [state])

  const bad = (field: FieldName): string | undefined =>
    state !== null && state.fields.includes(field) ? labels.invalidDetails : undefined
  const pinInvalid = state !== null && state.fields.includes('delivery.pin')
  const values = state?.values

  return (
    <form action={submit} className={styles.form} aria-label={labels.deliveryTitle}>
      {state !== null && <FormMessage tone="error">{state.message}</FormMessage>}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{labels.contactTitle}</h2>
        <Input
          key={`name-${submissionId}`}
          id="checkout-name"
          name="name"
          label={labels.fullName}
          hint={labels.fullNameHint}
          error={bad('contact.name')}
          autoComplete="name"
          defaultValue={values?.name}
          required
        />
        <Input
          key={`whatsapp-${submissionId}`}
          id="checkout-whatsapp"
          name="whatsapp"
          type="tel"
          label={labels.whatsapp}
          hint={labels.whatsappHint}
          error={bad('contact.whatsapp')}
          autoComplete="tel"
          defaultValue={values?.whatsapp}
          required
        />
        <Input
          key={`email-${submissionId}`}
          id="checkout-email"
          name="email"
          type="email"
          label={labels.email}
          error={bad('contact.email')}
          autoComplete="email"
          defaultValue={values?.email}
          required
        />
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{labels.deliveryTitle}</h2>
        <input type="hidden" name="locale" defaultValue={locale} />
        <input
          key={`lat-${submissionId}`}
          ref={latRef}
          type="hidden"
          name="lat"
          defaultValue={pin?.lat ?? ''}
        />
        <input
          key={`lng-${submissionId}`}
          ref={lngRef}
          type="hidden"
          name="lng"
          defaultValue={pin?.lng ?? ''}
        />
        <input
          key={`total-${submissionId}`}
          ref={totalRef}
          type="hidden"
          name="expectedTotalIdr"
          defaultValue={shownTotal.current}
        />
        <LocateDelivery
          labels={{
            locateBy: labels.locateBy,
            locateAddress: labels.locateAddress,
            locateLink: labels.locateLink,
            address: labels.address,
            addressFinding: labels.addressFinding,
            addressFound: labels.addressFound,
            addressNotFound: labels.addressNotFound,
            addressNoSearch: labels.addressNoSearch,
            mapPinRequired: labels.mapPinRequired,
            invalidPin: labels.invalidPin,
            invalidDetails: labels.invalidDetails,
            pin: {
              pasteLink: labels.pinPasteLink,
              search: labels.pinSearch,
              linkUnread: labels.pinLinkUnread,
            },
          }}
          browserKey={browserKey}
          pin={pin}
          place={address}
          onPin={onPin}
          addressInvalid={bad('delivery.address') !== undefined}
          pinInvalid={pinInvalid}
          addressValue={values?.address}
          submissionId={submissionId}
        />
        <Textarea
          key={`notes-${submissionId}`}
          id="checkout-notes"
          name="notes"
          label={labels.notes}
          rows={2}
          defaultValue={values?.notes}
        />
        <Textarea
          key={`gift-${submissionId}`}
          id="checkout-gift"
          name="giftNote"
          label={labels.giftNote}
          rows={2}
          defaultValue={values?.giftNote}
        />
      </section>

      <DeliveryPreview
        pin={pin}
        locale={locale}
        labels={labels.preview}
        itemsTotalIdr={expectedTotalIdr}
        onTotal={onTotal}
      />

      <div className={styles.submit}>
        <Button type="submit" loading={pendingSubmit}>
          {pendingSubmit ? labels.placing : labels.continueToPayment}
        </Button>
      </div>
    </form>
  )
}
