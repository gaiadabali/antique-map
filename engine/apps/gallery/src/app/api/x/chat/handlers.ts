/**
 * The gallery's chat (AI.md; TASKS.md 25.4): `@engine/chat`'s handlers on this app's own CMS
 * (`@engine/site/chat`), with the gallery's configuration alone — its curator's prompt, its tools
 * and its catalogue of published works, whose projection carries no price (DR-3). Each `chat/**`
 * route re-exports one.
 */
import 'server-only'

import { galleryChat } from '@engine/chat/server/sites'
import { chatRoutesFor } from '@engine/site/chat'

export const { chatSessionPost, chatSessionDelete, chatMessagePost, chatConsentPost } =
  chatRoutesFor({ gallery: galleryChat })
