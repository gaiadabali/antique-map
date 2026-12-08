'use client'

/**
 * "Find my order" (TASKS.md 7.3.a; EXPERIENCE-SHOP.md §2): an order number and the email or
 * WhatsApp number typed at checkout, posted to `requestTrackingLinkAction`. The answer is the same
 * words whatever happened server side — never whether an order exists.
 */
import { useActionState } from 'react'

import { Button } from '@engine/ui/button'
import { FormMessage } from '@engine/ui/form-message'
import { Input } from '@engine/ui/input'
import { PageHead } from '../ui/page-head'
import {
  requestTrackingLinkAction,
  type FindOrderState,
} from '../../../server/shop/tracking/actions'
import { trackingText } from './copy'
import styles from './tracking.module.css'

export type FindOrderProps = {
  readonly locale: 'en' | 'id'
}

export function FindOrder({ locale }: FindOrderProps): React.ReactElement {
  const text = trackingText(locale)
  const [state, submit, pending] = useActionState<FindOrderState | null, FormData>(
    requestTrackingLinkAction,
    null,
  )

  return (
    <div className={[styles.tracking, styles.findPage].join(' ')}>
      <PageHead id="find-order-title" title={text('tracking.find.title')} />
      <form
        action={submit}
        className={[styles.section, styles.find].join(' ')}
        aria-label={text('tracking.find.title')}
      >
        <input type="hidden" name="locale" value={locale} />
        <Input
          id="find-order-number"
          name="orderNumber"
          label={text('tracking.find.orderNumber')}
          inputMode="numeric"
          autoComplete="off"
          required
        />
        <Input
          id="find-order-contact"
          name="contact"
          label={text('tracking.find.contact')}
          hint={text('tracking.find.contactHint')}
          autoComplete="off"
          required
        />
        <Button type="submit" size="small" loading={pending} className={styles.findSubmit}>
          {pending ? text('tracking.find.sending') : text('tracking.find.submit')}
        </Button>
      </form>
      {state !== null && (
        <FormMessage tone={state.ok ? 'success' : 'error'}>{state.message}</FormMessage>
      )}
    </div>
  )
}
