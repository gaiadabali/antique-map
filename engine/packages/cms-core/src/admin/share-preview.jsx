'use client'
/**
 * The share preview (the owner's request, 2026-12-08): the card a link to the record makes on
 * WhatsApp, Facebook or X — the picture, the site's address, the title and the description — read
 * live from the form as the storefront's metadata reads the saved record
 * (`./share-preview-model`), with a note on each part that stands in for an empty sharing field.
 * A `ui` field's component; its field paths come in `clientProps`. `.jsx`: see
 * `./shared.jsx`'s header.
 */
import { useConfig, useFormFields, useTranslation } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { shareCopy } from './share-preview-copy'
import { keywordChecks, shareCardOf } from './share-preview-model'
import './share-preview.css'

/** A media record's file address, read with the editor's own session; `null` until known. */
function useMediaUrl(id) {
  const { config } = useConfig()
  const [found, setFound] = useState({ id: null, url: null })
  useEffect(() => {
    if (id === null || id === undefined) return undefined
    let live = true
    const api = config?.routes?.api ?? '/api'
    globalThis
      .fetch(`${api}/media/${encodeURIComponent(String(id))}?depth=0`, { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((doc) => {
        if (live) setFound({ id, url: typeof doc?.url === 'string' ? doc.url : null })
      })
      .catch(() => {
        if (live) setFound({ id, url: null })
      })
    return () => {
      live = false
    }
  }, [id, config?.routes?.api])
  return found.id === id ? found.url : null
}

export function SharePreview({
  title,
  description,
  image,
  fallbackTitle,
  fallbackDescription,
  fallbackImage,
  keyword,
  slug,
  siteField = 'site',
  site = 'shop',
}) {
  const { i18n } = useTranslation()
  const language = i18n?.language
  const state = useFormFields(([fields]) => fields)
  const card = shareCardOf(state ?? {}, {
    title,
    description,
    image,
    fallbackTitle,
    fallbackDescription,
    fallbackImage,
  })
  const checks = keywordChecks(state ?? {}, card, keyword, slug)
  const recordSite = state?.[siteField]?.value
  const siteKey = recordSite === 'gallery' || recordSite === 'shop' ? recordSite : site
  const mediaUrl = useMediaUrl(card.imageId)
  const picture = card.imageId === null ? `/${siteKey}/og.png` : mediaUrl
  // The address bar's host, read once in the browser (the server renders without one).
  const [host, setHost] = useState('')
  useEffect(() => setHost(globalThis.location?.host ?? ''), [])

  const notes = [
    card.fallback.title ? shareCopy('ownTitle', language) : null,
    card.fallback.description ? shareCopy('ownDescription', language) : null,
    card.fallback.image
      ? shareCopy(card.imageId === null ? 'siteCard' : 'ownImage', language)
      : null,
  ].filter(Boolean)

  return (
    <div className="share-preview field-type">
      <span className="share-preview__label">{shareCopy('heading', language)}</span>
      <p className="share-preview__help">{shareCopy('help', language)}</p>
      <figure className="share-preview__card" aria-label={shareCopy('heading', language)}>
        <div className="share-preview__picture">
          {picture ? <img src={picture} alt={shareCopy('pictureAlt', language)} /> : null}
        </div>
        <figcaption className="share-preview__text">
          {host ? <span className="share-preview__host">{host}</span> : null}
          <strong className="share-preview__title">
            {card.title || shareCopy('untitled', language)}
          </strong>
          <span className="share-preview__description">
            {card.description || shareCopy('noDescription', language)}
          </span>
        </figcaption>
      </figure>
      {checks.length > 0 ? (
        <ul className="share-preview__checks" aria-label={shareCopy('keywordHeading', language)}>
          {checks.map((check) => (
            <li key={check.part} data-found={check.found}>
              {`${shareCopy(`keyword_${check.part}`, language)}: ${shareCopy(check.found ? 'keywordFound' : 'keywordMissing', language)}`}
            </li>
          ))}
        </ul>
      ) : null}
      {notes.length > 0 ? (
        <p className="share-preview__note">
          {`${shareCopy('standIn', language)}: ${notes.join(' · ')}`}
        </p>
      ) : null}
    </div>
  )
}
