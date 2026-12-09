/** Types for `./row-link.jsx` — structural, see `../leads/inbox.d.ts`'s header. */
import type { ReactNode } from 'react'

import type { ProductCellProps } from './list-cells'

export function RowLink(props: {
  readonly collectionSlug: string
  readonly rowData?: { readonly id?: number | string }
  readonly label?: string
  readonly children?: ReactNode
}): ReactNode

export function ProductNameCell(props: ProductCellProps): ReactNode
