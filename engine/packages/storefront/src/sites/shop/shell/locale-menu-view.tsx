'use client'

/**
 * The language dropdown's client half (`./locale-menu`): a disclosure — a `<details>` whose
 * summary is the button, so the list opens without script too. With script it also closes on
 * Escape (focus back on the button) and on a click or focus outside it.
 */
import { useEffect, useRef } from 'react'

import styles from './locale-menu.module.css'

type Link = {
  readonly locale: string
  readonly href: string
  readonly name: string
  readonly current: boolean
}

type Props = {
  readonly label: string
  readonly current: { readonly code: string; readonly name: string }
  readonly links: readonly Link[]
}

export function LocaleMenuView({ label, current, links }: Props) {
  const ref = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const details = ref.current
    if (details === null) return
    const close = (event: Event) => {
      if (details.open && !details.contains(event.target as Node)) details.open = false
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !details.open) return
      details.open = false
      details.querySelector('summary')?.focus()
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  return (
    <nav aria-label={label}>
      <details ref={ref} className={styles.details}>
        <summary className={styles.button}>
          <span>{current.code}</span>
          <span className={styles.hidden}>{` · ${label}: ${current.name}`}</span>
          <svg className={styles.chevron} viewBox="0 0 10 6" aria-hidden="true" focusable="false">
            <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </summary>
        <ul className={styles.list}>
          {links.map((link) => (
            <li key={link.locale}>
              <a
                className={styles.link}
                href={link.href}
                hrefLang={link.locale}
                lang={link.locale}
                aria-current={link.current ? 'true' : undefined}
              >
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  )
}
