/**
 * What a gallery page receives from its route, in either app: today's app mounts these pages under
 * `app/(gallery)/gallery/[locale]/…`, the gallery app under `app/[locale]/…` (TASKS.md 25.3), and
 * both hand the same params — the locale, a slug, a path — as Next's own `PageProps` does.
 */
type SearchParams = Promise<Record<string, string | string[] | undefined>>

export type LocaleProps = { readonly params: Promise<{ locale: string }> }
export type ListingProps = LocaleProps & { readonly searchParams: SearchParams }
export type FacetsProps = {
  readonly params: Promise<{ locale: string; facets?: string[] }>
  readonly searchParams: SearchParams
}
export type SlugProps = { readonly params: Promise<{ locale: string; slug: string }> }
export type IdSlugProps = { readonly params: Promise<{ locale: string; idSlug: string }> }
export type PathProps = { readonly params: Promise<{ locale: string; path: string[] }> }
