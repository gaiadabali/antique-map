/**
 * The gallery's admin mount (C13): Payload's own root layout over the gallery's CMS
 * (`@engine/cms-gallery/payload.config`) — importing it touches no database. The admin wears the
 * Indies world as the shop's does: the brand's faces on `<html>` (next/font, served from our own
 * origin), the shared primitives and the admin's tokens, then the admin's theme
 * (`@engine/ui/admin/*`) — after Payload's own CSS, and unlayered, so they win over
 * `@layer payload-default`.
 */
import '@payloadcms/next/css'
import '@engine/ui/tokens/primitives.css'
import '@engine/ui/tokens/admin.css'
import '@engine/ui/admin/theme-base.css'
import '@engine/ui/admin/theme-shell.css'
import '@engine/ui/admin/theme-signin.css'
import '@engine/ui/admin/theme-forms.css'
import '@engine/ui/admin/theme-record.css'
import '@engine/ui/admin/theme-lists.css'
import '@engine/ui/admin/panels.css'

import config from '@engine/cms-gallery/payload.config'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import type { ServerFunctionClient } from 'payload'
import { connection } from 'next/server'
import type { ReactNode } from 'react'

import { fontVariables } from '@engine/ui/fonts'

import { importMap } from './admin/importMap.js'

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({ ...args, config, importMap })
}

/**
 * Payload's root layout checks the session (`initReq` reads the clock to expire it) apart from the
 * page, so the page's own `connection()` does not cover it: the layout says so first, or Cache
 * Components flags "new Date() while prerendering" on every admin screen. `instant = false` lets
 * that `connection()` sit outside `<Suspense>`, as the sites' root layouts do: an admin screen is
 * the signed-in person's, rendered per request, never a static shell.
 */
export const instant = false

export default async function Layout({ children }: { readonly children: ReactNode }) {
  await connection()
  return (
    <RootLayout
      config={config}
      htmlProps={{ className: fontVariables }}
      importMap={importMap}
      serverFunction={serverFunction}
    >
      {children}
    </RootLayout>
  )
}
