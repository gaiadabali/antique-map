'use client'

/**
 * The shop header's languages (the UI/UX revision of 2026-12-04: one header row): the current
 * language's code with a chevron, which opens a short list of the codes, each the visitor's page in
 * that language. A short list of links the visitor tabs through, so a disclosure, not a menu (no
 * `role="menu"`): Escape folds it and hands focus back to the button; a press or focus outside it
 * folds it too. On a phone the codes sit side by side in the drawer instead (`LocaleLinks`). Each
 * code also says its language's name, for a reader that hears the page. Every word arrives as a prop.
 */
import { useEffect, useId, useRef, useState } from 'react'

import hover from '../ui/hover-line.module.css'
import styles from './locale-menu.module.css'

export type LocaleOption = {
  /** The language's code, drawn in capitals ("EN", "ID"). */
  readonly locale: string
  readonly href: string
  readonly current: boolean
  /** The language's own name, said after its code. */
  readonly name: string
}

type Props = {
  readonly options: readonly LocaleOption[]
  /** The list's name ("Language"). */
  readonly label: string
}

function Code({ option }: { readonly option: LocaleOption }) {
  return (
    <>
      <span className={styles.code}>{option.locale}</span>
      <span className={styles.hidden}> {option.name}</span>
    </>
  )
}

export function LocaleMenu({ options, label }: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const current = options.find((option) => option.current) ?? options[0]

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus({ preventScroll: true })
    }
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])

  if (!current) return null
  return (
    <nav ref={root} className={styles.menu} aria-label={label}>
      <button
        ref={button}
        type="button"
        className={`${styles.toggle} ${hover.line}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((was) => !was)}
      >
        <Code option={current} />
        <svg
          className={styles.chevron}
          viewBox="0 0 10 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          aria-hidden="true"
        >
          <path d="m1 1 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul id={id} className={styles.panel}>
          {options.map((option) => (
            <li key={option.locale}>
              <a
                className={styles.option}
                href={option.href}
                hrefLang={option.locale}
                lang={option.locale}
                aria-current={option.current ? 'true' : undefined}
              >
                <Code option={option} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  )
}

/** The phone drawer's languages: the codes side by side, the current one in bold. */
export function LocaleLinks({ options, label }: Props) {
  return (
    <nav className={styles.links} aria-label={label}>
      <ul>
        {options.map((option) => (
          <li key={option.locale}>
            <a
              className={styles.option}
              href={option.href}
              hrefLang={option.locale}
              lang={option.locale}
              aria-current={option.current ? 'true' : undefined}
            >
              <Code option={option} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
