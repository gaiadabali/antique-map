'use client'

/**
 * The checkout's pin group (6-followup-4 #2): the "Pin your delivery spot" heading, the picker,
 * and — when the server refuses `delivery.pin` — the group marked invalid (no message: the owner's
 * feedback of 2026-12-09; the form keeps a pinless order from being sent at all).
 */
import { PinPicker, type Pin, type PinPickerLabels } from './pin-picker'
import styles from './checkout.module.css'

export type PinGroupProps = {
  readonly title: string
  readonly invalid: boolean
  readonly browserKey: string | null
  readonly labels: PinPickerLabels
  readonly pin: Pin | null
  readonly address: string | null
  readonly onPin: (pin: Pin | null, address: string | null) => void
}

const LABEL_ID = 'checkout-pin-label'

export function PinGroup({
  title,
  invalid,
  browserKey,
  labels,
  pin,
  address,
  onPin,
}: PinGroupProps): React.ReactElement {
  return (
    <div
      className={styles.pinGroup}
      role="group"
      aria-labelledby={LABEL_ID}
      aria-invalid={invalid ? 'true' : undefined}
    >
      <p id={LABEL_ID} className={styles.sectionTitle}>
        {title}
      </p>
      <PinPicker
        browserKey={browserKey}
        labels={labels}
        pin={pin}
        address={address}
        onPin={onPin}
      />
    </div>
  )
}
