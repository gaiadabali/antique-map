'use client'

/**
 * Where the parcel goes (the owner's feedback of 2026-12-08): the buyer chooses an **address** or a
 * **Google Maps link** — never typed coordinates, never "use my location". Either way the result
 * is the delivery pin, which picks the sending store and prices the fee (`DeliveryPreview`), and
 * which the order checks again on the server.
 *
 * - Address: the typed address is the courier's address (`address`), and is searched on the map
 *   when the field is left (`/api/x/geocode` with `query`; `server/shop/checkout/address-pin`);
 *   what was found is said under it. Pay with an address not yet searched searches it first
 *   (`locateRef`) and goes on once it is found — the buyer never has to give a link too.
 * - Google Maps link: the pin picker (the map when the browser key is served, the pasted link
 *   always); the courier's address is the place the link names, or its coordinates.
 */
import { useCallback, useRef, useState } from 'react'

import { Input } from '@engine/ui/input'
import { PinGroup } from './pin-group'
import type { Pin, PinPickerLabels } from './pin-picker'
import styles from './locate.module.css'

export type LocateLabels = {
  readonly locateBy: string
  readonly locateAddress: string
  readonly locateLink: string
  readonly address: string
  readonly addressPlaceholder: string
  readonly addressFinding: string
  readonly addressFound: string
  readonly addressNotFound: string
  readonly osmCredit: string
  readonly mapPinRequired: string
  readonly invalidDetails: string
  readonly pin: PinPickerLabels
}

type Mode = 'address' | 'link'

type Found =
  | { readonly state: 'idle' }
  | { readonly state: 'finding' }
  | { readonly state: 'found'; readonly place: string; readonly osm: boolean }
  | { readonly state: 'missing' }

type Props = {
  readonly labels: LocateLabels
  readonly browserKey: string | null
  readonly pin: Pin | null
  /** The place the pin names (the link's, or the address search's), for the link choice. */
  readonly place: string | null
  readonly onPin: (pin: Pin | null, place: string | null) => void
  /** The server refused the address or the pin. */
  readonly addressInvalid: boolean
  readonly pinInvalid: boolean
  /** The address the refused submission carried, echoed back. */
  readonly addressValue?: string
  /** Changes per refusal, so the address field remounts with the echoed value. */
  readonly submissionId: number
  /** Set here: finds the pin for Pay when there is none yet; true once it is set. */
  readonly locateRef: { current: (() => Promise<boolean>) | null }
}

/** Asks the route for the typed address's pin. */
async function searchAddress(
  query: string,
): Promise<{ pin: Pin; place: string; osm: boolean } | null> {
  try {
    const response = await fetch('/api/x/geocode', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query }),
    })
    const answer = (await response.json()) as {
      ok?: boolean
      lat?: number
      lng?: number
      address?: string
      source?: string
    }
    if (answer.ok && typeof answer.lat === 'number' && typeof answer.lng === 'number') {
      return {
        pin: { lat: answer.lat, lng: answer.lng },
        place: answer.address ?? query,
        osm: answer.source === 'osm',
      }
    }
    return null
  } catch {
    return null
  }
}

export function LocateDelivery({
  labels,
  browserKey,
  pin,
  place,
  onPin,
  addressInvalid,
  pinInvalid,
  addressValue,
  submissionId,
  locateRef,
}: Props): React.ReactElement {
  const [mode, setMode] = useState<Mode>('address')
  const [found, setFound] = useState<Found>({ state: 'idle' })
  const asked = useRef<string | null>(null)
  const pending = useRef<Promise<boolean>>(Promise.resolve(false))

  const choose = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    setFound({ state: 'idle' })
    asked.current = null
    onPin(null, null)
  }

  const find = useCallback(
    (text: string): Promise<boolean> => {
      const query = text.trim()
      if (query.length < 3) return Promise.resolve(false)
      if (query === asked.current) return pending.current
      asked.current = query
      setFound({ state: 'finding' })
      pending.current = searchAddress(query).then((answer) => {
        // A later search (or a change of choice) wins over a slow earlier one.
        if (asked.current !== query) return false
        if (answer !== null) {
          setFound({ state: 'found', place: answer.place, osm: answer.osm })
          onPin(answer.pin, answer.place)
          return true
        }
        setFound({ state: 'missing' })
        onPin(null, null)
        return false
      })
      return pending.current
    },
    [onPin],
  )

  // Pay without a pin: the address is searched now; the link field is where a link goes.
  locateRef.current = async () => {
    const field = document.getElementById(mode === 'address' ? 'checkout-address' : 'map-link')
    const ok =
      mode === 'address' && field instanceof HTMLInputElement ? await find(field.value) : false
    if (!ok) field?.focus()
    return ok
  }

  const status =
    found.state === 'finding'
      ? labels.addressFinding
      : found.state === 'found'
        ? // OpenStreetMap's data is credited wherever it is shown (its licence).
          labels.addressFound.replace('{place}', found.place) +
          (found.osm ? ` — ${labels.osmCredit}` : '')
        : found.state === 'missing'
          ? labels.addressNotFound
          : ''

  return (
    <div className={styles.locate}>
      <fieldset className={styles.choice}>
        <legend className={styles.question}>{labels.locateBy}</legend>
        <div className={styles.chips}>
          {(['address', 'link'] as const).map((each) => (
            <label key={each} className={styles.chip}>
              <input
                type="radio"
                name="locateBy"
                value={each}
                checked={mode === each}
                onChange={() => choose(each)}
                className={styles.chipInput}
              />
              <span>{each === 'address' ? labels.locateAddress : labels.locateLink}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {mode === 'address' ? (
        <div>
          <Input
            key={`address-${submissionId}`}
            id="checkout-address"
            name="address"
            label={labels.address}
            placeholder={labels.addressPlaceholder}
            error={addressInvalid ? labels.invalidDetails : undefined}
            autoComplete="street-address"
            defaultValue={addressValue}
            required
            onBlur={(event) => find(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              // Enter searches the address; it must never place the order.
              event.preventDefault()
              find(event.currentTarget.value)
            }}
            onChange={() => {
              // A changed address is searched again when the field is left.
              if (found.state !== 'idle') {
                asked.current = null
                pending.current = Promise.resolve(false)
                setFound({ state: 'idle' })
                onPin(null, null)
              }
            }}
          />
          <p
            className={styles.status}
            role="status"
            aria-live="polite"
            data-found={found.state === 'found' ? 'true' : undefined}
          >
            {status}
          </p>
        </div>
      ) : (
        <>
          {/* The courier's address: the place the link names, else its coordinates. */}
          <input
            type="hidden"
            name="address"
            value={place ?? (pin === null ? '' : `${pin.lat}, ${pin.lng}`)}
          />
          <PinGroup
            title={labels.mapPinRequired}
            invalid={pinInvalid || addressInvalid}
            browserKey={browserKey}
            labels={labels.pin}
            pin={pin}
            address={place}
            onPin={onPin}
          />
        </>
      )}
    </div>
  )
}
