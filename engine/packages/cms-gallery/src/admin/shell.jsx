/**
 * The gallery admin's frame: the sidebar and the home laid out by the gallery's plan
 * (`./nav-plan.ts`) through the shared views (`@engine/cms-core/admin/nav/view`,
 * `@engine/cms-core/admin/home/view`). `.jsx`: see `@engine/cms-core/admin/shared.jsx`'s header.
 */
import { PlannedHome } from '@engine/cms-core/admin/home/view'
import { PlannedNav } from '@engine/cms-core/admin/nav/view'

import { GALLERY_NAV_PLAN } from './nav-plan'

export function AdminNav(props) {
  return PlannedNav({ ...props, plan: GALLERY_NAV_PLAN })
}

export function HomeView(props) {
  return PlannedHome({ ...props, plan: GALLERY_NAV_PLAN })
}
