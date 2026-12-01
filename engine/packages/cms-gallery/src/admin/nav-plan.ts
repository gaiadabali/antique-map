/**
 * The gallery's sidebar plan (PLAN-V2 §4.1; `gallery-cms.md`), laid out by the shared mechanism
 * (`@engine/cms-core/admin/nav/plan`): the antiques first — works, makers, places, terms, masters
 * and the leads about them — then the content, the settings, and the technical records, folded, the
 * owner's alone. Nobody here is store staff: the gallery's roles are the owner and the editors.
 */
import { collection, global, OWNER, type NavSection } from '@engine/cms-core/admin/nav/plan'

export const GALLERY_NAV_PLAN: readonly NavSection[] = [
  {
    group: 'gallery',
    entries: [
      collection('works'),
      collection('makers'),
      collection('places'),
      collection('terms'),
      collection('masters'),
      collection('leads', OWNER),
    ],
  },
  { group: 'content', entries: [collection('pages'), collection('media')] },
  {
    group: 'settings',
    entries: [global('site-settings'), collection('users'), collection('chat-sessions')],
  },
  {
    group: 'technical',
    folded: true,
    entries: [collection('redirects', OWNER), collection('events', OWNER)],
  },
]
