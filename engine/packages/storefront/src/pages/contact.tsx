/**
 * The shop's contact page (the owner's request of 2026-12-09): a message by the website instead
 * of an email link — the form makes a `contact` lead in the CMS, which emails the owner. Its words
 * are the lexicon's, not a CMS page's; the contact and Turnstile's public site key are read at
 * request time (`sites/shop/contact/contact-page`).
 */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'

import { pageMetadata } from '@engine/site/seo'
import { loadSiteSettings } from '@engine/site/site-settings'
import { siteLocale } from '../shell/messages'
import { currentSite, siteHref } from '../shell/site'
import { ContactPage } from '../sites/shop/contact/contact-page'
import { contactText } from '../sites/shop/contact/messages'
import type { LocaleProps } from './props'

export async function generateMetadata({ params }: LocaleProps): Promise<Metadata> {
  const locale = siteLocale('shop', (await params).locale)
  const site = await currentSite('shop')
  if (locale === null || site.origin === null) return {}
  const t = contactText(locale)
  const href = siteHref('shop')
  return pageMetadata({
    site: 'shop',
    locale,
    paths: { en: href('contact', {}, 'en'), id: href('contact', {}, 'id') },
    title: t('contactPage.title'),
    description: t('contactPage.lede'),
    origin: site.origin,
  })
}

export default async function ShopContactPage({ params }: LocaleProps) {
  // Request time, as the shop's other dynamic pages (shell/site.ts).
  await connection()
  const locale = siteLocale('shop', (await params).locale)
  if (locale === null) notFound()
  const settings = await loadSiteSettings('shop', locale)
  return (
    <ContactPage
      locale={locale}
      contact={settings.contact}
      siteKey={process.env.TURNSTILE_SITE_KEY?.trim() || null}
      privacyHref={siteHref('shop')('page', { slug: 'privacy' }, locale)}
    />
  )
}
