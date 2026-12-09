'use client'

/**
 * The checkout's map pin (TASKS.md 6.3.a; EXPERIENCE-SHOP.md §6): inside `MapPinShell`, a Google
 * Maps canvas with Places autocomplete and a draggable pin when the browser key is served (read on
 * the server, passed as a prop — never hard-coded, never logged); without it — the local and CI
 * case — the fallback fully works: paste a Maps link, parsed and previewed here and **validated
 * again on the server** (the form's server action, and `/api/x/geocode`). No typed coordinates
 * and no "use my location" (the owner, 2026-12-08): a Maps link, or the form's address search.
 * Default centre: Denpasar.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { MapPinShell } from '@engine/ui/map-pin-shell'
import styles from './checkout.module.css'
import { loadMaps, type GListener, type GMarker, type GWindow } from './pin-picker-maps'
import { readMapsLink } from './pin-link'

export type Pin = { readonly lat: number; readonly lng: number }

export type PinPickerLabels = {
  readonly pasteLink: string
  readonly search: string
  /** Said when a pasted link gives no pin in Indonesia. */
  readonly linkUnread?: string
}

export type PinPickerProps = {
  /** `GOOGLE_MAPS_BROWSER_KEY`, read on the server; `null` in dev and CI, where the map is not. */
  readonly browserKey: string | null
  readonly labels: PinPickerLabels
  readonly pin: Pin | null
  readonly address: string | null
  /** `null` clears the pin — the form's own "no pin" state, not a new one. */
  readonly onPin: (pin: Pin | null, address: string | null) => void
}

/** Denpasar, the picker's default centre (EXPERIENCE-SHOP.md §6). */
const DEFAULT_CENTRE: Pin = { lat: -8.6705, lng: 115.2126 }

/**
 * Picks a pin: `onPin` fires synchronously with the coordinates first — so a submit right after a
 * drag or paste never races the reverse geocode and posts an empty lat/lng (6-followup-4 #1) —
 * then again with the address once it resolves, but only if `latestRef` still names this same pin
 * (a stale answer for an earlier pin must never overwrite a newer one).
 */
export function pickPin(
  next: Pin,
  withAddress: boolean,
  deps: {
    readonly latestRef: { current: Pin | null }
    readonly onPin: (pin: Pin, address: string | null) => void
    readonly resolveAddress: (pin: Pin) => Promise<string | null>
  },
): void {
  deps.latestRef.current = next
  deps.onPin(next, null)
  if (!withAddress) return
  void (async () => {
    const display = await deps.resolveAddress(next)
    if (deps.latestRef.current === next) deps.onPin(next, display)
  })()
}

/** Ask the route for the pin's display address; failure is quiet — the pin still stands. */
async function addressFor(pin: Pin): Promise<string | null> {
  try {
    const response = await fetch('/api/x/geocode', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lat: pin.lat, lng: pin.lng }),
    })
    if (!response.ok) return null
    const answer = (await response.json()) as { address?: unknown }
    return typeof answer.address === 'string' ? answer.address : null
  } catch {
    return null
  }
}

export function PinPicker({
  browserKey,
  labels,
  pin,
  address,
  onPin,
}: PinPickerProps): React.ReactElement {
  const mapDiv = useRef<HTMLDivElement | null>(null)
  const searchInput = useRef<HTMLInputElement | null>(null)
  const marker = useRef<GMarker | null>(null)
  const latestPin = useRef<Pin | null>(null)
  const [message, setMessage] = useState<string | undefined>(undefined)

  const pick = useCallback(
    (next: Pin, withAddress: boolean) => {
      pickPin(next, withAddress, { latestRef: latestPin, onPin, resolveAddress: addressFor })
    },
    [onPin],
  )

  // With a key: the map, the draggable pin and Places autocomplete. Without one, no map at all —
  // the fallback below is the whole picker.
  useEffect(() => {
    if (browserKey === null || mapDiv.current === null || searchInput.current === null) return
    let listeners: GListener[] = []
    loadMaps(browserKey, (maps) => {
      if (mapDiv.current === null || searchInput.current === null) return
      const centre = pin ?? DEFAULT_CENTRE
      const map = new maps.Map(mapDiv.current, {
        center: { lat: centre.lat, lng: centre.lng },
        zoom: pin === null ? 12 : 16,
        clickableIcons: false,
      })
      marker.current = new maps.Marker({
        map,
        position: { lat: centre.lat, lng: centre.lng },
        draggable: true,
      })
      listeners.push(
        marker.current.addListener('dragend', () => {
          const position = marker.current?.getPosition()
          if (position !== null && position !== undefined) {
            pick({ lat: position.lat(), lng: position.lng() }, true)
          }
        }),
      )
      const autocomplete = new maps.places.Autocomplete(searchInput.current, {
        componentRestrictions: { country: 'id' },
      })
      listeners.push(
        autocomplete.addListener('place_changed', () => {
          const location = autocomplete.getPlace().geometry?.location
          if (location !== undefined) pick({ lat: location.lat(), lng: location.lng() }, true)
        }),
      )
    })
    return () => {
      for (const listener of listeners) listener.remove()
      listeners = []
    }
    // The map is built once per key; later pin changes move the marker, not the map.
  }, [browserKey])

  // A pin set from outside (a pasted link) moves the map's marker too.
  useEffect(() => {
    const maps = (window as unknown as GWindow).google?.maps
    if (browserKey === null || maps === undefined || marker.current === null || pin === null) return
    marker.current.setPosition(new maps.LatLng(pin.lat, pin.lng))
  }, [browserKey, pin])

  // The link last read, so a paste and the field's blur that follows ask once.
  const lastLink = useRef<string | null>(null)

  const pasteLink = useCallback(
    (link: string) => {
      const asked = link.trim()
      if (asked === '' || asked === lastLink.current) return
      lastLink.current = asked
      void readMapsLink(asked).then((read) => {
        if (read === null) {
          // Not read (or not in Indonesia): said; the pin stays as it was, and a second try of
          // the same link asks again.
          lastLink.current = null
          setMessage(labels.linkUnread)
          return
        }
        setMessage(undefined)
        latestPin.current = read.pin
        onPin(read.pin, read.address)
      })
    },
    [onPin, labels.linkUnread],
  )

  return (
    <div className={styles.pinPicker}>
      <MapPinShell
        map={
          browserKey === null ? null : (
            <div className={styles.mapArea}>
              <input
                ref={searchInput}
                type="text"
                className={styles.search}
                placeholder={labels.search}
                aria-label={labels.search}
              />
              <div ref={mapDiv} className={styles.mapCanvas} />
            </div>
          )
        }
        address={address ?? undefined}
        pasteLinkLabel={labels.pasteLink}
        message={message}
        onPasteLink={pasteLink}
      />
    </div>
  )
}
