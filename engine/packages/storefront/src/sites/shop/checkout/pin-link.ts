/**
 * A pasted Google Maps link read into a pin by the server (`/api/x/geocode`, which follows a
 * phone's short link and checks the pin is in Indonesia): the pin and its display address, or
 * `null` when the link gives no pin there — never thrown, so the picker can say so.
 */
import type { Pin } from './pin-picker'

export async function readMapsLink(
  link: string,
): Promise<{ readonly pin: Pin; readonly address: string | null } | null> {
  try {
    const response = await fetch('/api/x/geocode', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ link }),
    })
    if (!response.ok) return null
    const answer = (await response.json()) as { lat?: unknown; lng?: unknown; address?: unknown }
    if (
      typeof answer.lat !== 'number' ||
      typeof answer.lng !== 'number' ||
      !Number.isFinite(answer.lat) ||
      !Number.isFinite(answer.lng)
    ) {
      return null
    }
    return {
      pin: { lat: answer.lat, lng: answer.lng },
      address: typeof answer.address === 'string' ? answer.address : null,
    }
  } catch {
    return null
  }
}
