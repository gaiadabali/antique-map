/** Types for `./leads-export.jsx` — structural, as `./language-link.d.ts`. */
export type LeadsExportLinkProps = {
  readonly user?: unknown
  readonly i18n?: { readonly language?: string }
  readonly searchParams?: Readonly<Record<string, unknown>>
  readonly site?: string
  /** The kinds of lead this CMS takes; every kind when absent. */
  readonly kinds?: readonly string[]
}

export function LeadsExportLink(props: LeadsExportLinkProps): unknown
