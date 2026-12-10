/**
 * The shop's shell (the redesign of 2026-10-20), the same in either app: the skip link; a staff
 * member's draft-preview line (`PreviewBar`, TASKS.md 27.5.a); the owner's dated announcement
 * (`shop-header`, judged against the clock here, per request — TASKS.md 27.5.c); the shop's header
 * with its menu, search and bag; the page; the shop's footer; and the floating chat button
 * (`ChatLauncher`, docked — the panel's own JavaScript loads only once it is opened).
 *
 * Contact values are `site-settings`' public fields (`loadSiteSettings`); the menu, footer and logo
 * are `shop-header`'s and `shop-footer`'s (`loadShopNavigation`). The brand link and language
 * switcher are the shell's shared parts (`@engine/site/shell`), drawn the same on both sites.
 */
import { sisterOrigin, type SiteLocale } from '@engine/config/sites'
import type { ReactNode } from 'react'

import { ChatLauncher } from '@engine/chat/client/launcher'
import { ChatPageProvider } from '@engine/chat/client/page-context'
import { chatPanelText, suggestedStarts } from '@engine/chat/client/panel-text'
import type { ShellMessageKey } from '@engine/i18n/shell'
import {
  Announcement,
  BrandLink,
  chatContact,
  localeLinks,
  type ShellFrame,
} from '@engine/site/shell'
import { loadSiteSettings } from '@engine/site/site-settings'

import { loadShopNavigation } from '../server/shop/pages/navigation/load'
import { announcementLive } from '../server/shop/pages/navigation/resolve'
import { previewReader } from '../server/shop/pages/preview'
import { contactIconLinks } from '../sites/shop/shell/contact-icons'
import { ContactStrip, contactLinesOf } from '../sites/shop/shell/contact-strip'
import { LocaleLinks, LocaleMenu } from '../sites/shop/shell/locale-menu'
import { PreviewBar } from '../sites/shop/shell/preview-bar'
import { TrackingTags } from '../sites/shop/shell/tracking-tags'
import { ShopFooter } from '../sites/shop/shell/shop-footer'
import { ShopHeaderSlot } from '../sites/shop/shell/shop-header-slot'
import { colourProps } from '../sites/shop/ui/colour-props'
import { shopOrigin, type ShellText } from './site'

type Props = {
  readonly shell: ShellFrame
  readonly t: ShellText
  readonly children: ReactNode
}

export async function ShopShell({ shell, t, children }: Props) {
  const locale = shell.locale as SiteLocale
  const [settings, nav, reader, links] = await Promise.all([
    loadSiteSettings('shop', locale),
    loadShopNavigation(locale),
    previewReader(),
    localeLinks(shell, { stay: true }),
  ])
  // Judged now, per request, never inside a cache entry: a dated announcement starts and ends on time.
  const announcement = announcementLive(nav.announcement, new Date()) ? nav.announcement : null
  const chatText = chatPanelText(locale, 'shop')
  // A dark header colour takes the owner's logo for dark grounds, when there is one.
  const headerLogo = (nav.colours.header?.dark ? nav.logo.dark : null) ?? nav.logo.light
  const newTab = (label: string) => t('shell.newTab', { label })
  const languages = links.map((link) => ({
    ...link,
    name: t(`shell.locale.${link.locale}` as ShellMessageKey),
  }))
  // The header's icons: the owner's accounts, then WhatsApp (the contact bar's, before the one row).
  const icons = contactIconLinks(
    settings.social,
    contactLinesOf(settings.contact, locale).find((line) => line.key === 'whatsapp'),
  )
  return (
    <ChatPageProvider>
      <a className="skip-link" href="#main">
        {t('shell.skipToContent')}
      </a>
      {reader !== null ? <PreviewBar locale={locale} /> : null}
      <Announcement text={announcement?.text ?? null} link={announcement?.link} t={t} />
      {/* One header row (the UI/UX revision of 2026-12-04): the contact bar above it is gone, its
          icons beside the bag, on a phone too (2026-12-07), so the phone's menu keeps the contact
          lines without the icons. The contact stays in the footer as well (TASKS.md 28.2). */}
      <ShopHeaderSlot
        locale={shell.locale}
        logo={<BrandLink shell={shell} t={t} src={headerLogo} />}
        colour={colourProps(nav.colours.header, '--header-background', '--header-ink')}
        drawerLogo={<BrandLink shell={shell} t={t} src={nav.logo.light} />}
        locales={<LocaleMenu options={languages} label={t('shell.languages')} />}
        drawerLocales={<LocaleLinks options={languages} label={t('shell.languages')} />}
        icons={icons}
        newTab={newTab}
        menu={nav.menu}
        contact={<ContactStrip contact={settings.contact} locale={locale} />}
        t={t}
      />
      <main id="main" className="site-main">
        {children}
      </main>
      <ShopFooter
        locale={shell.locale}
        logo={nav.logo.light ?? shell.logo}
        settings={settings}
        nav={nav}
        t={t}
      />
      <ChatLauncher
        label={t('shell.chat')}
        dock
        // The design pass: the round chat icon alone at every width, its words its name.
        iconOnly
        icon="round"
        site="shop"
        locale={locale}
        origin={shopOrigin() ?? ''}
        // The chat's card to the gallery of originals links there (TASKS.md 23.4).
        sisterOrigin={sisterOrigin('shop') ?? ''}
        turnstileSiteKey={process.env.TURNSTILE_SITE_KEY?.trim() || null}
        text={chatText}
        suggestions={suggestedStarts(chatText, 'shop')}
        contact={chatContact(settings.contact)}
      />
      {/* The owner's tracking tags, when set (Site settings → Tracking). */}
      <TrackingTags snippet={settings.tracking} />
    </ChatPageProvider>
  )
}
