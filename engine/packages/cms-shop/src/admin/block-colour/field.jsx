'use client'
/**
 * A page block's background colour (the owner's request, 2026-12-10): the `background` text field
 * of every shop block (`collections/pages/blocks/fields`), drawn as the browser's own colour picker
 * beside a hex box. Picking fills the box; typing a valid `#rrggbb` moves the picker. Empty keeps
 * the section's designed colour, which the clear button restores. The field's own `validate`
 * refuses anything but `#` and six hex digits on save. `.jsx`: see `../leads/shared.jsx`'s header.
 */
import { FieldDescription, FieldError, FieldLabel, useField, useTranslation } from '@payloadcms/ui'
import { mergeFieldStyles } from '@payloadcms/ui/shared'

import { L } from './copy'
import './block-colour.css'

const HEX = /^#[0-9a-f]{6}$/i
// The picker needs some colour to show while the field is empty: white, until one is chosen.
const BLANK = '#ffffff'

export function BlockColourField({ field, path, readOnly }) {
  const { i18n } = useTranslation()
  const language = i18n?.language
  const { value, setValue, showError } = useField({ path })
  const text = typeof value === 'string' ? value : ''
  const valid = HEX.test(text)
  const id = `field-${path.replace(/\./g, '__')}`
  const locked = readOnly === true || field?.admin?.readOnly === true

  return (
    <div className="field-type text bc-field" style={mergeFieldStyles(field)}>
      <FieldLabel label={field?.label} path={path} htmlFor={id} />
      <div className="bc-row">
        <input
          type="color"
          className="bc-picker"
          aria-label={L('pick', language)}
          value={valid ? text.toLowerCase() : BLANK}
          disabled={locked}
          onChange={(event) => setValue(event.target.value.toLowerCase())}
        />
        <input
          id={id}
          type="text"
          className="bc-hex"
          aria-label={L('hex', language)}
          placeholder={L('usual', language)}
          maxLength={7}
          spellCheck={false}
          value={text}
          disabled={locked}
          onChange={(event) => {
            const typed = event.target.value.trim()
            setValue(typed === '' ? null : typed)
          }}
        />
        {text !== '' && !locked ? (
          <button type="button" className="bc-clear" onClick={() => setValue(null)}>
            {L('clear', language)}
          </button>
        ) : null}
      </div>
      <FieldError path={path} showError={showError} />
      <FieldDescription description={field?.admin?.description} path={path} />
    </div>
  )
}
