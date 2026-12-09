/**
 * Above the leads list (the owner's request, 2026-12-09: the leads in Payload's own list, not an
 * inbox of their own): "Export CSV", the spreadsheet of the rows the list's filter shows — its kind
 * and status (`./leads-export-href`). A server component in the collection's `beforeListTable`;
 * the owner's alone, as the leads are (the export refuses anyone else before reading). Today's one
 * CMS passes `site` (its list shows the shop's leads alone). `.jsx`: see `./leads/shared.jsx`'s
 * header.
 */
import { hasRole } from '../access/user-roles'
import { L } from './leads-copy'
import { leadsExportHref } from './leads-export-href'

export function LeadsExportLink({ user, i18n, searchParams, site }) {
  if (!hasRole(user, 'owner')) return null
  const language = i18n?.language === 'id' ? 'id' : 'en'
  return (
    <div className="ix-inline-form">
      <a
        className="ix-btn ix-btn--quiet"
        href={leadsExportHref(searchParams, site)}
        download
        title={L('exportCsvHint', language)}
      >
        {L('exportCsv', language)}
      </a>
    </div>
  )
}
