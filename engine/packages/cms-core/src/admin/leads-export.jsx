/**
 * Above the leads list (the owner's requests, 2026-12-09 and 2026-12-10): "Export CSV", folded,
 * opening a short form for what the spreadsheet holds — a range of days, the kinds of enquiry, a
 * status and a source — that downloads the file (`GET /api/leads/export`,
 * `../collections/leads/export-filter`). It starts with the kind and status the list's own filter
 * shows (`./leads-export-href`); nothing chosen exports every lead. A server component in the
 * collection's `beforeListTable`, plain HTML with no script; the owner's alone, as the leads are
 * (the export refuses anyone else before reading). The kinds offered are the CMS's own (`kinds`);
 * today's one CMS passes `site` too (its list shows the shop's leads alone). `.jsx`: see
 * `./leads/shared.jsx`'s header.
 */
import { hasRole } from '../access/user-roles'
import {
  LEAD_KIND_LABELS,
  LEAD_KINDS,
  LEAD_STATUS_LABELS,
  LEAD_STATUSES,
  SOURCE_LABELS,
  SOURCES,
} from '../collections/leads/kinds'
import { L } from './leads-copy'
import { listFilter } from './leads-export-href'

function Choice({ name, label, values, labels, chosen, language }) {
  return (
    <label className="ix-export__field">
      <span className="ix-label">{label}</span>
      <select className="ix-input" name={name} defaultValue={chosen ?? ''}>
        <option value="">{L('filterAll', language)}</option>
        {values.map((value) => (
          <option key={value} value={value}>
            {labels[value][language]}
          </option>
        ))}
      </select>
    </label>
  )
}

export function LeadsExportLink({ user, i18n, searchParams, site, kinds }) {
  if (!hasRole(user, 'owner')) return null
  const language = i18n?.language === 'id' ? 'id' : 'en'
  const { kind, status } = listFilter(searchParams)
  const offered = (kinds ?? LEAD_KINDS).filter((value) => value in LEAD_KIND_LABELS)
  return (
    <details className="ix-export">
      <summary className="ix-btn">{L('exportCsv', language)}</summary>
      <form method="get" action="/api/leads/export" className="ix-filter ix-export__form">
        {site ? <input type="hidden" name="site" value={site} /> : null}
        <label className="ix-export__field">
          <span className="ix-label">{L('exportFrom', language)}</span>
          <input className="ix-input" type="date" name="from" />
        </label>
        <label className="ix-export__field">
          <span className="ix-label">{L('exportTo', language)}</span>
          <input className="ix-input" type="date" name="to" />
        </label>
        <fieldset className="ix-export__kinds">
          <legend className="ix-label">{L('exportKinds', language)}</legend>
          {offered.map((value) => (
            <label key={value} className="ix-export__kind">
              <input
                className="ix-check"
                type="checkbox"
                name="kind"
                value={value}
                defaultChecked={value === kind}
              />
              {LEAD_KIND_LABELS[value][language]}
            </label>
          ))}
        </fieldset>
        <Choice
          name="status"
          label={L('exportStatus', language)}
          values={LEAD_STATUSES}
          labels={LEAD_STATUS_LABELS}
          chosen={status}
          language={language}
        />
        <Choice
          name="source"
          label={L('exportSource', language)}
          values={SOURCES}
          labels={SOURCE_LABELS}
          language={language}
        />
        <button type="submit" className="ix-btn ix-btn--primary">
          {L('exportDownload', language)}
        </button>
        <p className="ix-muted ix-export__hint">{L('exportCsvHint', language)}</p>
      </form>
    </details>
  )
}
