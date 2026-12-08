'use client'

/**
 * A paged rail's nodes (`./rail`, `paged`; the UI/UX revision of 2026-12-08): reads which card is
 * in view as the rail scrolls, by a swipe, an arrow or a node, and scrolls the rail to a node's
 * card. It also marks the rail's ends on its row (`data-edge`), so the arrows beside the card can
 * dim there. The rail and its cards stay on the server; this is the only client part.
 */
import { useEffect, useState } from 'react'

import { Nodes } from './nodes'

type Props = {
  /** The rail's list. */
  readonly listId: string
  readonly count: number
  readonly className?: string
}

function stepOf(rail: HTMLElement): number {
  const first = rail.firstElementChild as HTMLElement | null
  const gap = parseFloat(getComputedStyle(rail).columnGap) || 0
  return (first?.offsetWidth ?? 0) + gap
}

export function RailNodes({ listId, count, className }: Props) {
  const [at, setAt] = useState(0)
  useEffect(() => {
    const rail = document.getElementById(listId)
    if (!rail) return
    let frame = 0
    const read = () => {
      frame = 0
      const step = stepOf(rail)
      if (step <= 0) return
      const end = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 1
      const index = end ? count - 1 : Math.round(rail.scrollLeft / step)
      setAt(Math.min(count - 1, Math.max(0, index)))
    }
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(read)
    }
    rail.addEventListener('scroll', onScroll, { passive: true })
    read()
    return () => {
      rail.removeEventListener('scroll', onScroll)
      if (frame !== 0) cancelAnimationFrame(frame)
    }
  }, [listId, count])

  const pick = (index: number) => {
    const rail = document.getElementById(listId)
    if (!rail) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    rail.scrollTo({ left: index * stepOf(rail), behavior: still ? 'auto' : 'smooth' })
  }

  const edge = at === 0 ? 'start' : at === count - 1 ? 'end' : undefined
  return (
    <div className={className} data-edge={count > 1 ? edge : 'both'}>
      <Nodes count={count} at={at} onPick={pick} />
    </div>
  )
}
