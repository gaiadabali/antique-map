import type { ReactNode } from 'react'

import styles from './map-pin-shell.module.css'

export type MapPinShellProps = {
  /** The map itself (the checkout's Google Maps canvas); none while the map is unavailable. */
  readonly map?: ReactNode
  /** Said in the map's place when there is no map, instead of an empty frame. */
  readonly unavailableLabel?: string
  /** A word on the last try — a link that could not be read, a location refused — read aloud. */
  readonly message?: string
  readonly address?: string
  readonly useLocationLabel?: string
  readonly pasteLinkLabel?: string
  readonly placeholder?: string
  readonly onUseLocation?: () => void
  readonly onPasteLink?: (link: string) => void
}

/** Frame for the checkout pin picker: map slot, address, locate button and a fallback paste input. */
export function MapPinShell({
  map,
  address,
  useLocationLabel = 'Use my location',
  pasteLinkLabel = 'Or paste a Google Maps link',
  placeholder = 'https://maps.app.goo.gl/...',
  onUseLocation,
  onPasteLink,
  unavailableLabel,
  message,
}: MapPinShellProps): React.ReactElement {
  return (
    <div className={styles.shell}>
      {map ? (
        <div className={styles.map}>{map}</div>
      ) : unavailableLabel ? (
        <p className={styles.unavailable}>{unavailableLabel}</p>
      ) : null}

      {address && <div className={styles.address}>{address}</div>}

      {/* The locate button only where the caller offers it (the shop's checkout no longer does). */}
      {onUseLocation ? (
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={onUseLocation}>
            {useLocationLabel}
          </button>
        </div>
      ) : null}

      {/* A div, not a form: the shell sits inside the checkout's own form, and a form in a form is
          invalid HTML (the server's parser drops the inner one, so hydration disagrees). Enter in
          the field is the submit. */}
      <div className={styles.fallback}>
        <label htmlFor="map-link" className={styles.label}>
          {pasteLinkLabel}
        </label>
        <input
          id="map-link"
          name="mapLink"
          type="url"
          placeholder={placeholder}
          className={styles.input}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            // Enter here asks for the link to be read; it must never place the order.
            event.preventDefault()
            onPasteLink?.(event.currentTarget.value)
          }}
          // A pasted link is read at once, and a typed one when the field is left: a buyer who
          // pastes and goes straight on to pay has their pin (Enter was the only way before).
          onPaste={(event) => {
            const pasted = event.clipboardData.getData('text')
            if (pasted.trim() !== '') onPasteLink?.(pasted)
          }}
          onBlur={(event) => {
            if (event.currentTarget.value.trim() !== '') onPasteLink?.(event.currentTarget.value)
          }}
        />
      </div>

      <p className={styles.message} role="status" aria-live="polite">
        {message ?? ''}
      </p>
    </div>
  )
}
