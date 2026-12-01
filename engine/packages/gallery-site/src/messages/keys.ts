/**
 * The lexicon's shared keys (`@engine/i18n/lexicon`) joined with the gallery's copy for a locale
 * (CONVENTIONS.md §6): keys in code, values in the gallery's lexicon files
 * (`../sites/gallery/lexicon/<locale>.json`), how they sound `docs/design/gallery/voice.md`. A key
 * whose last segment names a contract code spells it as the code, a loader's `MessageVM` reads
 * `message.<code>`, and a form field's label is its C2 `name`. Copy never carries a figure of its own.
 */
import { SITES, type SiteLocale } from '@engine/config/sites'
import { createMessages, type Messages } from '@engine/i18n'
import { LEXICON_MESSAGES, type LexiconMessageKey } from '@engine/i18n/lexicon'

import { SITE_COPY } from '../shell/copy'

export { LEXICON_MESSAGES, type LexiconMessageKey }

export function lexiconMessages(site: 'gallery', locale: SiteLocale): Messages<LexiconMessageKey> {
  return createMessages({
    defaults: LEXICON_MESSAGES,
    locale,
    defaultLocale: SITES[site].locales.default,
    copy: SITE_COPY[site],
  })
}
