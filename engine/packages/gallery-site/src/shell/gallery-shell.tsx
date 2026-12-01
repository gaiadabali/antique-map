/**
 * The gallery's designed shell (the design team's drawings, phase 4.3.a), the same in either app
 * (today's app under `app/(gallery)/gallery/[locale]`, the gallery app under `app/[locale]`): a
 * header with the logo, the site's primary navigation and the language switcher keeping the current
 * path; the floating chat button (`ChatLauncher`, 8.2 — the panel's own JavaScript loads only once
 * it is opened); and a footer with contact, hours, the sister-site bridge and the legal links. Built
 * from the shared UI components and the tokens (`shell.module.css`); every word comes from the
 * gallery's lexicon, except the chat panel's own words, resolved by `chatPanelText()` (8.2).
 *
 * Contact values are read by `loadSiteSettings()` (`@engine/site/site-settings`): the
 * `site-settings` global is owner-only, so that loader uses `overrideAccess: true` with an explicit
 * `select` of only the public contact fields. If it answers nothing, the footer shows the lexicon's
 * placeholder text, marked as such.
 *
 * The shop draws its own shell (`ShopShell`, `@engine/storefront/shell`); each root layout hands its
 * root its own site's shell, so neither site's scripts carry the other's header and menu (the
 * home's JS budget, DESIGN-SYSTEM.md).
 */
import type { LocaleCode } from '@engine/config/constants'
import type { SiteLocale } from '@engine/config/sites'
import type { ReactNode } from 'react'

import { Header } from '@engine/ui/header'
import { ChatLauncher } from '@engine/chat/client/launcher'
import { ChatPageProvider } from '@engine/chat/client/page-context'
import { chatPanelText, suggestedStarts } from '@engine/chat/client/panel-text'
import { Announcement, BrandLink, chatContact, LocaleSwitcher } from '@engine/site/shell'
import { loadSiteSettings } from '@engine/site/site-settings'

import { PrimaryNav } from './primary-nav'
import { SiteFooter } from './site-footer'
import { galleryOrigin, type ShellText } from './site'

/** What the shell knows of the gallery and the locale (today's app's `SiteShellVM` fits it). */
export type GalleryShellFrame = {
  readonly site: { readonly key: 'gallery'; readonly name: string }
  readonly locale: LocaleCode
  readonly homeHref: string
  readonly locales: readonly { locale: LocaleCode; href: string; current: boolean }[]
  readonly logo: string
  readonly logoOnDark: string
}

export type GalleryShellProps = {
  readonly shell: GalleryShellFrame
  readonly t: ShellText
  readonly children: ReactNode
}

export async function GalleryShell({ shell, t, children }: GalleryShellProps) {
  const locale = shell.locale as SiteLocale
  const settings = await loadSiteSettings('gallery', locale)
  const chatText = chatPanelText(locale, 'gallery')
  return (
    <ChatPageProvider>
      <a className="skip-link" href="#main">
        {t('shell.skipToContent')}
      </a>
      <Announcement text={settings.announcement} t={t} />
      <Header
        logo={<BrandLink shell={shell} t={t} />}
        nav={<PrimaryNav locale={shell.locale} t={t} />}
        openLabel={t('shell.menu.open')}
        closeLabel={t('shell.menu.close')}
        menuLabel={t('shell.menu')}
        actions={<LocaleSwitcher shell={shell} t={t} />}
      />
      <main id="main" className="site-main">
        {children}
      </main>
      <SiteFooter shell={shell} settings={settings} t={t} />
      <ChatLauncher
        label={t('shell.chat')}
        dock={false}
        site="gallery"
        locale={locale}
        origin={galleryOrigin() ?? ''}
        turnstileSiteKey={process.env.TURNSTILE_SITE_KEY?.trim() || null}
        text={chatText}
        suggestions={suggestedStarts(chatText, 'gallery')}
        contact={chatContact(settings.contact)}
      />
    </ChatPageProvider>
  )
}
