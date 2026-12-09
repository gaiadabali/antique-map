'use client'
/**
 * A product list cell that opens the product (the owner's feedback of 2026-12-08: "a product
 * clicked does nothing"). Payload links only the list's first column, and only through its own
 * cell; the product list starts with the photo, a custom cell, so no cell linked at all. This
 * wraps the photo and the name: on the list, a link to the product's editor; in a list drawer (a
 * relationship picking a product), a button that picks it, as Payload's own first cell does.
 * `.jsx`: see `../leads/shared.jsx`'s header.
 */
import { Link, useConfig, useListDrawerContext } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'

/** `label` names a link whose content is only a picture (the photo column). */
export function RowLink({ collectionSlug, rowData, label, children }) {
  const { drawerSlug, onSelect } = useListDrawerContext()
  const { config } = useConfig()
  const id = rowData?.id
  if (id === undefined || id === null) return children
  if (drawerSlug) {
    return (
      <button
        type="button"
        className="pe-row-link"
        aria-label={label}
        onClick={() => onSelect?.({ collectionSlug, doc: rowData, docID: id })}
      >
        {children}
      </button>
    )
  }
  const href = formatAdminURL({
    adminRoute: config.routes.admin,
    path: `/collections/${collectionSlug}/${encodeURIComponent(String(id))}`,
  })
  return (
    <Link className="pe-row-link" href={href} prefetch={false} aria-label={label}>
      {children}
    </Link>
  )
}

/** The name column: the product's name, opening it. */
export function ProductNameCell({ cellData, collectionSlug, rowData }) {
  const name = typeof cellData === 'string' && cellData !== '' ? cellData : `#${rowData?.id ?? ''}`
  return (
    <RowLink collectionSlug={collectionSlug ?? 'products'} rowData={rowData}>
      <span>{name}</span>
    </RowLink>
  )
}
