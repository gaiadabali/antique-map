/**
 * The quick filters above every admin list's table (Payload's `beforeListTable`; the owner's
 * request, 2026-12-07): a row of chips for each filter the collection needs (`./specs`, carried on
 * `custom.quickFilters`) — its status, a select's options, a yes-or-no, a time — each chip with how
 * many records it holds. A chip is a link: the list's own `where` in the address (`./filters`), so
 * Payload filters the table, and the counts are what the signed-in person may read
 * (`overrideAccess: false`, the list's own base filter kept). Payload's "Filters" button is hidden
 * by the admin's styles (`@engine/ui/admin/theme-filters.css`). `.jsx`: see `../shared.jsx`.
 */
import {
  constraintsFor,
  currentSelection,
  fieldOf,
  hrefFor,
  TIME_CHOICES,
  whereOf,
} from './filters'
import { DEFAULT_FILTERS, fieldNamed, labelIn, optionsOf } from './specs'

const WORDS = {
  label: { en: 'Quick filters', id: 'Filter cepat' },
  status: { en: 'Status', id: 'Status' },
  updatedAt: { en: 'Last changed', id: 'Terakhir diubah' },
  createdAt: { en: 'Created', id: 'Dibuat' },
  all: { en: 'All', id: 'Semua' },
  published: { en: 'Live', id: 'Tayang' },
  draft: { en: 'Draft', id: 'Draf' },
  true: { en: 'Yes', id: 'Ya' },
  false: { en: 'No', id: 'Tidak' },
  any: { en: 'Any time', id: 'Kapan saja' },
  today: { en: 'Today', id: 'Hari ini' },
  '7d': { en: 'Last 7 days', id: '7 hari terakhir' },
  '30d': { en: 'Last 30 days', id: '30 hari terakhir' },
}

const say = (key, language) => WORDS[key]?.[language] ?? WORDS[key]?.en ?? key

async function baseOf(collectionConfig) {
  const base = collectionConfig.admin?.baseFilter ?? collectionConfig.admin?.baseListFilter
  if (typeof base !== 'function') return null
  try {
    return (await base({ limit: 0, page: 1, req: undefined, sort: '' })) ?? null
  } catch {
    return null
  }
}

/** A row's title and its choices (values and words), from the filter and the collection's field. */
function rowOf(filter, collectionConfig, language) {
  if (filter.type === 'status') {
    if (!collectionConfig.versions?.drafts) return null
    return {
      title: say('status', language),
      choices: ['all', 'published', 'draft'].map((value) => ({
        value,
        label: say(value, language),
      })),
    }
  }
  if (filter.type === 'time') {
    return {
      title: labelIn(filter.label, language, say(filter.field, language)),
      choices: TIME_CHOICES.map((value) => ({ value, label: say(value, language) })),
    }
  }
  const field = fieldNamed(collectionConfig.fields, filter.field)
  if (!field) return null
  const title = labelIn(filter.label ?? field.label, language, filter.field)
  if (filter.type === 'boolean') {
    return {
      title,
      choices: ['all', 'true', 'false'].map((value) => ({ value, label: say(value, language) })),
    }
  }
  const options = optionsOf(field, language)
  if (options.length === 0) return null
  return { title, choices: [{ value: 'all', label: say('all', language) }, ...options] }
}

/** How many records a selection holds, as the person may read them; `null` if unknown. */
async function countOf({ payload, user, slug, base, selection, filters, now }) {
  const and = [...(base ? [base] : []), ...constraintsFor(selection, filters, now)]
  try {
    const { totalDocs } = await payload.count({
      collection: slug,
      overrideAccess: false,
      user,
      ...(and.length > 0 ? { where: { and } } : {}),
    })
    return totalDocs
  } catch {
    return null
  }
}

function Chip({ href, active, label, count }) {
  return (
    <a
      href={href}
      className={`ix-chip${active ? ' ix-chip--on' : ''}`}
      aria-current={active ? 'true' : undefined}
    >
      <span>{label}</span>
      {count === null ? null : <span className="ix-chip__count">{count}</span>}
    </a>
  )
}

export async function ListQuickFilters(props) {
  const { collectionConfig, payload, searchParams, user, i18n } = props
  if (!collectionConfig || !payload || !user) return null
  const language = i18n?.language === 'id' ? 'id' : 'en'
  const specs = collectionConfig.custom?.quickFilters ?? DEFAULT_FILTERS
  const rows = specs
    .map((filter) => ({ filter, row: rowOf(filter, collectionConfig, language) }))
    .filter(({ row }) => row !== null)
  if (rows.length === 0) return null
  const filters = rows.map(({ filter }) => filter)
  const slug = collectionConfig.slug
  const now = new Date()
  const current = currentSelection(whereOf(searchParams), filters, now)
  const base = await baseOf(collectionConfig)
  const path = `${payload.config.routes?.admin ?? '/admin'}/collections/${slug}`

  const drawn = await Promise.all(
    rows.map(async ({ filter, row }) => {
      const field = fieldOf(filter)
      const chips = await Promise.all(
        row.choices.map(async (choice) => {
          const selection = { ...current, [field]: choice.value }
          return {
            key: choice.value,
            label: choice.label,
            href: hrefFor(path, searchParams, selection, filters, now),
            active: current[field] === choice.value,
            count: await countOf({ payload, user, slug, base, selection, filters, now }),
          }
        }),
      )
      return { key: field, title: row.title, chips }
    }),
  )

  return (
    <nav className="ix-filters" aria-label={say('label', language)}>
      {drawn.map((row) => (
        <div key={row.key} className="ix-filters__row">
          <span className="ix-filters__label">{row.title}</span>
          <div className="ix-filters__chips">
            {row.chips.map(({ key, ...chip }) => (
              <Chip key={key} {...chip} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}
