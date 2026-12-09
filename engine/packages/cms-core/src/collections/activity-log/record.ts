/**
 * What one activity-log row says (`./index`): which action a save was — made, changed, published,
 * unpublished, a draft saved, deleted — which fields it changed, by name only, and the document's
 * name as staff know it. Pure: the plugin (`./plugin`) hands it the documents Payload gives its
 * hooks. Values are never copied — a price, an address or a buyer's details never reach the log —
 * and the account's own secrets are not even named.
 */
export const ACTIVITY_ACTIONS = [
  'create',
  'update',
  'draft',
  'publish',
  'unpublish',
  'delete',
  'login',
  'login-failed',
] as const
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]

export const ACTIVITY_ACTION_LABELS: Record<ActivityAction, { en: string; id: string }> = {
  create: { en: 'Created', id: 'Dibuat' },
  update: { en: 'Changed', id: 'Diubah' },
  draft: { en: 'Draft saved', id: 'Draf disimpan' },
  publish: { en: 'Published', id: 'Diterbitkan' },
  unpublish: { en: 'Unpublished', id: 'Diturunkan' },
  delete: { en: 'Deleted', id: 'Dihapus' },
  login: { en: 'Signed in', id: 'Masuk' },
  'login-failed': { en: 'Sign-in refused', id: 'Gagal masuk' },
}

type Doc = Record<string, unknown> | null | undefined

/** Never named in the log: bookkeeping, and an account's secrets and sign-in state. */
const NOT_LOGGED = new Set([
  'id',
  'createdAt',
  'updatedAt',
  '_status',
  'globalType',
  'hash',
  'salt',
  'password',
  'resetPasswordToken',
  'resetPasswordExpiration',
  'loginAttempts',
  'lockUntil',
  'sessions',
  'apiKey',
  'apiKeyIndex',
  'enableAPIKey',
  '_verificationToken',
  '_verified',
])

/** A relation as its id, so a populated document and its bare id compare equal. */
function comparable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(comparable)
  if (value !== null && typeof value === 'object') {
    const row = value as Record<string, unknown>
    if ('id' in row && ('createdAt' in row || 'updatedAt' in row)) return row.id
    return Object.fromEntries(Object.entries(row).map(([key, inner]) => [key, comparable(inner)]))
  }
  return value
}

/** The top-level fields whose value differs between the two documents, in the document's order. */
export function changedFields(previous: Doc, next: Doc): string[] {
  const before = previous ?? {}
  const after = next ?? {}
  const keys = [...new Set([...Object.keys(after), ...Object.keys(before)])]
  return keys.filter(
    (key) =>
      !NOT_LOGGED.has(key) &&
      JSON.stringify(comparable(before[key])) !== JSON.stringify(comparable(after[key])),
  )
}

/**
 * Which action a save was. A draft saved over a published document leaves the published one in
 * place (`draft`); taking a published document back to a draft without saving a draft is
 * unpublishing it.
 */
export function actionOf(
  operation: 'create' | 'update',
  previous: Doc,
  next: Doc,
  draftSave: boolean,
): ActivityAction {
  const was = previous?._status
  const now = next?._status
  if (now === 'published' && was !== 'published') return 'publish'
  if (now === 'draft' && draftSave) return operation === 'create' ? 'create' : 'draft'
  if (now === 'draft' && was === 'published') return 'unpublish'
  return operation
}

const NAME_FIELDS = ['title', 'name', 'label', 'orderNumber', 'sku', 'slug', 'email', 'filename']

/** The document's name as staff know it, else its id; never longer than 200 characters. */
export function titleOf(doc: Doc, id: unknown): string {
  for (const field of NAME_FIELDS) {
    const value = doc?.[field]
    if ((typeof value === 'string' && value.trim() !== '') || typeof value === 'number') {
      return String(value).trim().slice(0, 200)
    }
  }
  return id === undefined || id === null ? '' : `#${String(id)}`
}
