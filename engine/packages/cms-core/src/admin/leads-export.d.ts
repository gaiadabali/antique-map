/** Types for `./leads-export.jsx` — structural, as `./language-link.d.ts`. */
export type LeadsExportLinkProps = {
  readonly user?: unknown
  readonly i18n?: { readonly language?: string }
  readonly searchParams?: Readonly<Record<string, unknown>>
  readonly site?: string
}

export function LeadsExportLink(props: LeadsExportLinkProps): unknown
