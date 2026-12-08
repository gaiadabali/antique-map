/**
 * The sidebar's foot (`./nav/view.jsx`), a server component every signed-in person's sidebar
 * renders: it carries the laptop's open sidebar (`./nav-open.jsx`) and the names Payload's own
 * markup gets wrong, put right (`./a11y/mends.jsx`). It once also held a "Bahasa Indonesia /
 * English" link to the account page; the owner had it taken out (2026-12-08) — the admin's
 * language is still set on the account page, under Language. The name stays, as the CMSs' admin
 * barrels export it. `.jsx`: see `./leads/shared.jsx`'s header.
 */
import { NavOpenOnLaptop } from './nav-open'
import { PayloadA11yMends } from './a11y/mends'

export async function LanguageLink({ user }) {
  if (!user) return null
  return (
    <>
      <NavOpenOnLaptop />
      <PayloadA11yMends />
    </>
  )
}
