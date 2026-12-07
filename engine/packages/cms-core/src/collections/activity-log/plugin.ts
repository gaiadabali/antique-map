/**
 * The plugin that writes the activity log (`./collection`): added last to a CMS's plugins, it
 * adds the collection and hooks every other collection and global — a save, a publish, an
 * unpublish, a draft saved and a delete by a signed-in staff member each write one row — and the
 * staff accounts' sign-ins, accepted or refused.
 *
 * Not logged: writes with no signed-in staff member (a visitor's enquiry, a payment webhook, a
 * seed, a cron), the draft autosave's every keystroke, a save that changed nothing, and the
 * records that are themselves logs (analytics events, payment events, this log). A row that cannot
 * be written is reported in the server log and never fails the save it describes: each row is
 * written in its own transaction, never the save's — one failed statement inside a Postgres
 * transaction aborts all of it, and a log missing its table (a database not yet migrated) once
 * turned every sign-in back to the login screen.
 */
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionAfterErrorHook,
  CollectionAfterLoginHook,
  CollectionConfig,
  GlobalAfterChangeHook,
  Payload,
  PayloadRequest,
  Plugin,
  RequestContext,
} from 'payload'

import { ActivityLog } from './collection'
import {
  ACTIVITY_ACTION_LABELS,
  actionOf,
  changedFields,
  titleOf,
  type ActivityAction,
} from './record'
import { ACTIVITY_LOG_SLUG } from './slug'

export { ACTIVITY_LOG_SLUG } from './slug'

/** Records that are logs already, and Payload's own bookkeeping. */
const NOT_HOOKED = new Set([
  ACTIVITY_LOG_SLUG,
  'events',
  'payment-events',
  'payload-preferences',
  'payload-locked-documents',
  'payload-migrations',
  'payload-jobs',
  'payload-kv',
])

type Staff = { readonly id: number | string; readonly email: string }

type Entry = {
  readonly action: ActivityAction
  readonly target: string
  readonly staff: Staff | null
  readonly email?: string
  readonly docId?: unknown
  readonly docTitle?: string
  readonly fields?: readonly string[]
  readonly locale?: string
}

const flag = (value: unknown) => value === true || value === 'true'

/** A collection's or global's name as the admin's sidebar shows it, in English; else its slug. */
function labelOf(label: unknown, slug: string): string {
  if (typeof label === 'string' && label.trim() !== '') return label
  if (label && typeof label === 'object') {
    const en = (label as Record<string, unknown>).en
    if (typeof en === 'string' && en.trim() !== '') return en
  }
  return slug
}

const collectionLabel = (collection: { slug: string; labels?: { plural?: unknown } }) =>
  labelOf(collection.labels?.plural, collection.slug)

function staffOf(req: PayloadRequest): Staff | null {
  const user = req.user as { id?: number | string; email?: unknown; collection?: string } | null
  if (!user || user.id === undefined || (user.collection && user.collection !== 'users')) {
    return null
  }
  return { id: user.id, email: typeof user.email === 'string' ? user.email : '' }
}

const skipped = (req: PayloadRequest, context: RequestContext | undefined) =>
  context?.activityLog === 'skip' || flag(req.query?.autosave)

/**
 * Queues one row and returns at once: the save or sign-in it describes is never held for it. The
 * row is written on its own connection once that one is free — never inside the save's
 * transaction (one failed statement there aborts the whole save), and never awaited while the
 * save holds its connection (a small pool would wait on itself).
 */
function write(payload: Payload, entry: Entry): void {
  void writeRow(payload, entry)
}

async function writeRow(payload: Payload, entry: Entry) {
  const email = (entry.staff?.email || entry.email || '').slice(0, 200)
  const fields = (entry.fields ?? []).join(', ').slice(0, 2000)
  const title = entry.docTitle ?? ''
  const summary = [
    email || '—',
    ACTIVITY_ACTION_LABELS[entry.action].en.toLowerCase(),
    entry.target,
    title ? `“${title}”` : '',
    fields ? `(${fields})` : '',
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 400)
  try {
    await payload.create({
      collection: ACTIVITY_LOG_SLUG as never,
      overrideAccess: true,
      context: { activityLog: 'skip' },
      data: {
        summary,
        action: entry.action,
        user: entry.staff?.id ?? null,
        userEmail: email,
        target: entry.target,
        docId: entry.docId === undefined || entry.docId === null ? '' : String(entry.docId),
        docTitle: title,
        fields,
        locale: entry.locale ?? '',
      } as never,
    })
  } catch (error) {
    payload.logger.warn({ err: error, entry: entry.action }, 'activity log: row not written')
  }
}

const afterChange: CollectionAfterChangeHook = async (args) => {
  const { collection, doc, previousDoc, operation, req, context } = args
  const staff = staffOf(req)
  if (staff === null || skipped(req, context)) return
  const before = operation === 'create' ? null : previousDoc
  const action = actionOf(operation, before, doc, flag(req.query?.draft))
  const fields = operation === 'create' ? [] : changedFields(before, doc)
  if ((action === 'update' || action === 'draft') && fields.length === 0) return
  write(req.payload, {
    action,
    target: collectionLabel(collection),
    staff,
    docId: doc?.id,
    docTitle: titleOf(doc, doc?.id),
    fields,
    locale: typeof req.locale === 'string' ? req.locale : undefined,
  })
}

const afterDelete: CollectionAfterDeleteHook = async ({ collection, doc, id, req, context }) => {
  const staff = staffOf(req)
  if (staff === null || skipped(req, context)) return
  write(req.payload, {
    action: 'delete',
    target: collectionLabel(collection),
    staff,
    docId: id,
    docTitle: titleOf(doc, id),
  })
}

const afterGlobalChange: GlobalAfterChangeHook = async ({
  global,
  doc,
  previousDoc,
  req,
  context,
}) => {
  const staff = staffOf(req)
  if (staff === null || skipped(req, context)) return
  const fields = changedFields(previousDoc, doc)
  if (fields.length === 0) return
  write(req.payload, {
    action: 'update',
    target: labelOf(global.label, global.slug),
    staff,
    fields,
    locale: typeof req.locale === 'string' ? req.locale : undefined,
  })
}

const afterLogin: CollectionAfterLoginHook = async ({ collection, user, req }) => {
  const staff = { id: user.id, email: typeof user.email === 'string' ? user.email : '' }
  write(req.payload, { action: 'login', target: collectionLabel(collection), staff })
}

/** A refused sign-in: the address tried, written apart from the failed request's transaction. */
const afterLoginError: CollectionAfterErrorHook = async ({ error, req, collection }) => {
  const name = (error as { name?: string } | null)?.name
  if (name !== 'AuthenticationError' && name !== 'LockedAuth') return
  if (!String(req.pathname ?? req.url ?? '').endsWith('/login')) return
  const tried = (req.data as { email?: unknown } | undefined)?.email
  write(req.payload, {
    action: 'login-failed',
    target: collectionLabel(collection),
    staff: null,
    email: typeof tried === 'string' ? tried : '',
  })
}

function hooked(collection: CollectionConfig): CollectionConfig {
  if (NOT_HOOKED.has(collection.slug)) return collection
  const hooks = collection.hooks ?? {}
  return {
    ...collection,
    hooks: {
      ...hooks,
      afterChange: [...(hooks.afterChange ?? []), afterChange],
      afterDelete: [...(hooks.afterDelete ?? []), afterDelete],
      ...(collection.auth
        ? {
            afterLogin: [...(hooks.afterLogin ?? []), afterLogin],
            afterError: [...(hooks.afterError ?? []), afterLoginError],
          }
        : {}),
    },
  }
}

/** Adds the activity log to a CMS: the collection, and the hooks that write it. */
export function activityLogPlugin(): Plugin {
  return (config) => ({
    ...config,
    collections: [...(config.collections ?? []).map(hooked), ActivityLog],
    globals: (config.globals ?? []).map((global) => ({
      ...global,
      hooks: {
        ...global.hooks,
        afterChange: [...(global.hooks?.afterChange ?? []), afterGlobalChange],
      },
    })),
  })
}
