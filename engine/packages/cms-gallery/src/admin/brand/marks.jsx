/**
 * The gallery admin's two marks, Payload's `admin.components.graphics`: the sign-in page's wordmark
 * (`Logo`) and the small one in the sidebar and breadcrumbs (`Icon`). Type only, set in the brand's
 * faces by the admin's stylesheets (`@engine/ui/admin/theme-shell.css`, `.ix-mark*`): no image, so
 * it is sharp at every size and needs no asset until the gallery's own logo arrives (TASKS.md 25.3).
 * `.jsx`: see `@engine/cms-core/admin/shared.jsx`'s header.
 */

const NAME = 'Indies Gallery'

/** The sign-in mark: the page's one heading, in a `<header>` so it is the page's banner (axe `region`). */
export function AdminLogo() {
  return (
    <header className="ix-mark ix-mark--logo">
      <h1 className="ix-mark__name">{NAME}</h1>
    </header>
  )
}

/** The small mark, for the sidebar's head and the breadcrumbs' home. */
export function AdminIcon() {
  return <span className="ix-mark ix-mark--icon">{NAME}</span>
}
