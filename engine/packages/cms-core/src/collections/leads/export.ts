/**
 * The leads as a spreadsheet (`GET /api/leads/export`; the owner's request, 2026-12-07: "a button
 * to export", for the newsletter's sign-ups first): the leads the inbox shows for its filter — a
 * kind, a status, a site — as a CSV file to download, one row a lead, newest first. Owner only, as
 * the leads are: a request from anyone else is refused before anything is read, and the read
 * itself runs as the owner (`overrideAccess: false`).
 *
 * The file opens in Excel and Google Sheets as it is: UTF-8 with a byte-order mark, quoted cells,
 * and a cell that starts like a formula (`=`, `+`, `-`, `@`) kept as text, so a visitor's words
 * never run as one. Never cached, never indexed.
 */
import type { Endpoint, PayloadHandler, Where } from 'payload'

import { hasRole } from '../../access/user-roles'
import {
  LEAD_KIND_LABELS,
  LEAD_KINDS,
  LEAD_STATUS_LABELS,
  LEAD_STATUSES,
  type LeadKind,
  type LeadStatus,
} from './kinds'

type Row = Record<string, unknown>

/** A lead's export columns, in order: their headings and how each reads the lead. */
const COLUMNS: readonly [string, (lead: Row) => unknown][] = [
  ['Received', (lead) => lead.createdAt],
  ['Kind', (lead) => LEAD_KIND_LABELS[lead.kind as LeadKind]?.en ?? lead.kind],
  ['Status', (lead) => LEAD_STATUS_LABELS[lead.status as LeadStatus]?.en ?? lead.status],
  ['Name', (lead) => (lead.payload as Row | undefined)?.name],
  ['Email', (lead) => (lead.payload as Row | undefined)?.email],
  ['WhatsApp', (lead) => (lead.payload as Row | undefined)?.whatsapp],
  ['Preferred channel', (lead) => (lead.payload as Row | undefined)?.preferredChannel],
  ['Language', (lead) => (lead.payload as Row | undefined)?.locale],
  ['Message', (lead) => (lead.payload as Row | undefined)?.message],
  ['Source', (lead) => lead.source],
  ['Site', (lead) => lead.site],
  ['Consent version', (lead) => (lead.payload as Row | undefined)?.consentVersion],
  ['Consent given', (lead) => (lead.payload as Row | undefined)?.consentAt],
]

/** One cell: text, quoted, with a formula's first character made harmless. */
export function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

/** UTF-8's byte-order mark: Excel reads the file as UTF-8 only with it. */
const BYTE_ORDER_MARK = String.fromCharCode(0xfeff)
/** A spreadsheet's line ending. */
const CRLF = String.fromCharCode(13, 10)

/** The leads as CSV: a heading row, then a row a lead, with the byte-order mark Excel needs. */
export function leadsCsv(leads: readonly Row[], withSite: boolean): string {
  const columns = COLUMNS.filter(([heading]) => withSite || heading !== 'Site')
  const lines = [
    columns.map(([heading]) => csvCell(heading)).join(','),
    ...leads.map((lead) => columns.map(([, read]) => csvCell(read(lead))).join(',')),
  ]
  return BYTE_ORDER_MARK + lines.join(CRLF) + CRLF
}

const one = (value: unknown) => (Array.isArray(value) ? value[0] : value)

/** The inbox's filter from the address: a known kind, a known status, a site; anything else none. */
export function exportWhere(query: Readonly<Record<string, unknown>>): Where | undefined {
  const kind = one(query.kind)
  const status = one(query.status)
  const site = one(query.site)
  const and: Where[] = []
  if (typeof site === 'string' && (site === 'shop' || site === 'gallery')) {
    and.push({ site: { equals: site } })
  }
  if (typeof kind === 'string' && (LEAD_KINDS as readonly string[]).includes(kind)) {
    and.push({ kind: { equals: kind } })
  }
  if (typeof status === 'string' && (LEAD_STATUSES as readonly string[]).includes(status)) {
    and.push({ status: { equals: status } })
  }
  return and.length > 0 ? { and } : undefined
}

/** At most this many leads in one file: well past the shop's, and a bound on one request. */
export const EXPORT_LIMIT = 10_000

const exportLeads: PayloadHandler = async (req) => {
  if (!hasRole(req.user, 'owner')) {
    return Response.json({ error: 'Only the owner exports the leads.' }, { status: 403 })
  }
  const query = (req.query ?? {}) as Record<string, unknown>
  const where = exportWhere(query)
  const found = await req.payload.find({
    collection: 'leads',
    overrideAccess: false,
    user: req.user,
    depth: 0,
    limit: EXPORT_LIMIT,
    pagination: false,
    sort: '-createdAt',
    ...(where ? { where } : {}),
  })
  const withSite = Boolean(
    req.payload.collections.leads?.config.fields.some(
      (field) => 'name' in field && field.name === 'site',
    ),
  )
  const kind = one(query.kind)
  const label =
    typeof kind === 'string' && (LEAD_KINDS as readonly string[]).includes(kind) ? kind : 'all'
  const day = new Date().toISOString().slice(0, 10)
  return new Response(leadsCsv(found.docs as unknown as Row[], withSite), {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="leads-${label}-${day}.csv"`,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  })
}

export const leadsExportEndpoint: Endpoint = {
  path: '/export',
  method: 'get',
  handler: exportLeads,
}
