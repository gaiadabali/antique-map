'use client'

/**
 * The shop's header (the redesign of 2026-10-20, the handoff's Poster Club skeleton), one row: the
 * stacked logo at the left with the links in small capitals beside it, and at the right three
 * groups split by thin upright rules: the languages (a code with a chevron, `./locale-menu`), search
 * and the bag, then the owner's accounts as icons (the UI/UX revisions of 2026-12-04, the contact
 * bar above it gone, and of 2026-12-07, the logo moved to the left and the icons drawn closer) —
 * sticky, with a hairline under it, white on every page; over the home's hero it lies clear until
 * the page moves (the UI/UX revision of 2026-12-08, a trial; `./shop-header.module.css`). On a
 * phone (the UI/UX revisions of 2026-12-07) the logo stands at the left, search, the bag and the
 * icons at the right, then the menu button at the far right, where the drawer's close button
 * stands; the links and the languages (straight under the links) move into a full-screen drawer
 * behind it, which slides in from the right, the button's side, and back out when closed (it
 * stays mounted until its exit has played). The markup runs in the order the eye reads it on
 * either screen, so the keyboard follows the same path. Every word arrives as a prop.
 */
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import hover from '../ui/hover-line.module.css'
import { useRailSteps } from '../ui/rail-steps'
import groups from './header-right.module.css'
import styles from './shop-header.module.css'
import type { ColourProps } from '../ui/colour-props'

export type ShopNavLink = {
  readonly href: string
  readonly label: string
  readonly current: boolean
  /** A web address off the shop: opens in a new tab, its label saying so. */
  readonly newTabLabel?: string
}

/** A menu link's new-tab attributes, when it leaves the shop. */
const away = (link: ShopNavLink) =>
  link.newTabLabel
    ? { target: '_blank', rel: 'noopener noreferrer', 'aria-label': link.newTabLabel }
    : {}

type Props = {
  readonly logo: ReactNode
  readonly links: readonly ShopNavLink[]
  /** The header's languages (`./locale-menu`). */
  readonly locales: ReactNode
  /** The drawer's languages; the header's when none is given. */
  readonly drawerLocales?: ReactNode
  /** The contact details, in the phone's menu (TASKS.md 28.2). */
  readonly contact?: ReactNode
  /** The search toggle (`./search-bar`). */
  readonly search: ReactNode
  readonly bag: ReactNode
  /** The owner's accounts as icons, beside the bag (`./contact-icons`). */
  readonly social?: ReactNode
  readonly navLabel: string
  readonly openLabel: string
  readonly closeLabel: string
  readonly menuLabel: string
  /** The owner's header colour (`../ui/colour-props`); none keeps the white. */
  readonly colour?: ColourProps
  /** The logo in the white phone menu, when the header's own is for a dark colour. */
  readonly drawerLogo?: ReactNode
}

export function ShopHeader({
  logo,
  colour = {},
  drawerLogo,
  links,
  locales,
  drawerLocales,
  contact,
  search,
  bag,
  social,
  navLabel,
  openLabel,
  closeLabel,
  menuLabel,
}: Props) {
  const [open, setOpen] = useState(false)
  // mounted: the drawer stays in the page while its exit plays, then leaves
  const [mounted, setMounted] = useState(false)
  const menuId = useId()
  useRailSteps() // the home's rails (Server Components) step through this one listener
  const closeRef = useRef<HTMLButtonElement>(null)
  const openRef = useRef<HTMLButtonElement>(null)

  const close = useCallback(() => {
    setOpen(false)
    // Without preventScroll the browser scrolls to the sticky header's place in the flow, so the
    // page jumped up on every close (the owner, 2026-12-10).
    openRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!open) return
    // The page behind holds still while the drawer is open. Held at the root, not the body: a body
    // with `overflow: hidden` becomes its own scroller, and the sticky contact bar above the header
    // then rides up out of sight with the page's scroll (the owner's report, 2026-11-24).
    const root = document.documentElement
    const previousRoot = root.style.overflow
    root.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = previousRoot
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  return (
    <header className={styles.header} {...colour}>
      <div className={styles.logo}>{logo}</div>
      <nav className={styles.nav} aria-label={navLabel}>
        <ul className={styles.navList}>
          {links.map((link) => (
            <li key={link.href}>
              <a
                className={`${styles.navLink} ${hover.line}`}
                href={link.href}
                aria-current={link.current ? 'page' : undefined}
                {...away(link)}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className={groups.right}>
        <div className={groups.locales}>{locales}</div>
        <div className={groups.tools}>
          {search}
          {bag}
        </div>
        {social ? <div className={groups.social}>{social}</div> : null}
      </div>
      <button
        ref={openRef}
        type="button"
        className={styles.burger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={openLabel}
        onClick={() => {
          setMounted(true)
          setOpen(true)
        }}
      >
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>

      {mounted && (
        <div
          className={styles.drawer}
          data-state={open ? 'open' : 'closing'}
          aria-hidden={open ? undefined : true}
          onAnimationEnd={(event) => {
            if (!open && event.target === event.currentTarget) setMounted(false)
          }}
          id={menuId}
          role="dialog"
          aria-modal="true"
          aria-label={menuLabel}
        >
          <div className={styles.drawerTop}>
            <div className={styles.drawerLogo}>{drawerLogo ?? logo}</div>
            <button
              ref={closeRef}
              type="button"
              className={styles.cross}
              aria-label={closeLabel}
              onClick={close}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>
          <nav aria-label={navLabel} className={styles.drawerNav}>
            <ul>
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={link.current ? 'page' : undefined}
                    {...away(link)}
                    onClick={() => setOpen(false)}
                  >
                    <span>{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className={styles.drawerLocales}>{drawerLocales ?? locales}</div>
          {contact}
        </div>
      )}
    </header>
  )
}
