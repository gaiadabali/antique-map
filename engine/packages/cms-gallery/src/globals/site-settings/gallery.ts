/**
 * The gallery's group of `site-settings` (CONTENT-MODEL.md §6, AI.md §1): contact, the reply
 * promise, hours, the announcement, social links, who hears of a lead, and the chat helper. No
 * delivery: the gallery has no checkout. The named group `gallery` keeps its data path; the tab
 * around it is presentation only — the gallery's own CMS holds the group alone (`./index`), today's
 * one CMS this tab beside the shop's (`@engine/cms`'s `globals/site-settings/sites`).
 */
import { aiGroup, contactGroup, socialField } from '@engine/cms-core/globals/site-settings'
import {
  AI,
  announcement,
  CONTACT,
  hours,
  leadNotifyEmails,
  replyPromise,
} from '@engine/cms-core/globals/site-settings/common'
import type { Tab } from 'payload'

export const galleryTab: Tab = {
  label: { en: 'Indies Gallery', id: 'Indies Gallery' },
  description: {
    en: 'Settings for the antiques site. It has no checkout, so there is no delivery here.',
    id: 'Pengaturan situs barang antik. Situs ini tanpa checkout, jadi tidak ada pengiriman.',
  },
  fields: [
    {
      name: 'gallery',
      type: 'group',
      label: { en: 'Indies Gallery', id: 'Indies Gallery' },
      fields: [
        contactGroup(CONTACT),
        replyPromise(),
        hours(),
        announcement(),
        socialField(),
        leadNotifyEmails(),
        aiGroup(AI),
      ],
    },
  ],
}
