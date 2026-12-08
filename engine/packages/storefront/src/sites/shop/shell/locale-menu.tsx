/**
 * The shop header's language choice as a dropdown (the owner, 2026-12-08): a small button showing
 * the current language's code, opening a list of English and Bahasa Indonesia, each keeping the
 * page being read (`localeLinks`, the shared switcher's addresses). The phone's drawer keeps the
 * plain list (`LocaleSwitcher`). The client half is `./locale-menu-view`.
 */
import { localeLinks, type ShellFrame, type ShellT } from '@engine/site/shell'
import type { ShellMessageKey } from '@engine/i18n/shell'

import { LocaleMenuView } from './locale-menu-view'

export async function LocaleMenu({ shell, t }: { shell: ShellFrame; t: ShellT }) {
  const { current, links } = await localeLinks(shell)
  const name = (locale: string) => t(`shell.locale.${locale}` as ShellMessageKey)
  return (
    <LocaleMenuView
      label={t('shell.languages')}
      current={{ code: current.toUpperCase(), name: name(current) }}
      links={links.map(({ locale, href }) => ({
        locale,
        href,
        name: name(locale),
        current: locale === current,
      }))}
    />
  )
}
