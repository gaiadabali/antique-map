'use client'

/**
 * A paged rail's nodes (`./rail`, `paged`; the UI/UX revisions of 2026-12-08): one node for each
 * place the rail can stand at — every card on a phone, where one shows at a time; on a desktop,
 * where four show, every card the row can start at (eight cards, five places), as the arrows step
 * it one card at a time. Reads the place as the rail scrolls, by a swipe, an arrow or a node, and
 * scrolls the rail to a node's place. It also marks the rail's ends on its row (`data-edge`), so the
 * arrows beside the card can dim there. The rail and its cards stay on the server; this is the
 * only client part.
 */
import { useEffect, useState } from 'react'

import { Nodes } from './nodes'

type Props = {
  /** The rail's list. */
  readonly listId: string
  readonly count: number
  readonly className?: string
}

/** One card's width and the gap after it: how far one place is from the next. */
function stepOf(rail: HTMLElement): number {
  const first = rail.firstElementChild as HTMLElement | null
  const gap = parseFloat(getComputedStyle(rail).columnGap) || 0
  return (first?.offsetWidth ?? 0) + gap
}

/** How many places the rail can stand at: the cards less those that show with the first. */
function placesOf(rail: HTMLElement, count: number): number {
  const step = stepOf(rail)
  if (step <= 0) return count
  const style = getComputedStyle(rail)
  const gap = parseFloat(style.columnGap) || 0
  const inner =
    rail.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
  const inView = Math.max(1, Math.round((inner + gap) / step))
  return Math.max(1, count - inView + 1)
}

export function RailNodes({ listId, count, className }: Props) {
  const [at, setAt] = useState(0)
  // Every card until the rail is measured: a phone's count, drawn by the server.
  const [places, setPlaces] = useState(count)
  useEffect(() => {
    const rail = document.getElementById(listId)
    if (!rail) return
    let frame = 0
    const read = () => {
      frame = 0
      const step = stepOf(rail)
      if (step <= 0) return
      const last = placesOf(rail, count) - 1
      const end = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 1
      setPlaces(last + 1)
      setAt(end ? last : Math.min(last, Math.max(0, Math.round(rail.scrollLeft / step))))
    }
    const later = () => {
      if (frame === 0) frame = requestAnimationFrame(read)
    }
    rail.addEventListener('scroll', later, { passive: true })
    // a turned phone or a resized window changes how many cards show
    const resize = new ResizeObserver(later)
    resize.observe(rail)
    read()
    return () => {
      rail.removeEventListener('scroll', later)
      resize.disconnect()
      if (frame !== 0) cancelAnimationFrame(frame)
    }
  }, [listId, count])

  const pick = (index: number) => {
    const rail = document.getElementById(listId)
    if (!rail) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    rail.scrollTo({ left: index * stepOf(rail), behavior: still ? 'auto' : 'smooth' })
  }

  const edge = places <= 1 ? 'both' : at === 0 ? 'start' : at === places - 1 ? 'end' : undefined
  return (
    <div className={className} data-edge={edge}>
      {places > 1 ? <Nodes count={places} at={at} onPick={pick} /> : null}
    </div>
  )
}
