import config from '@engine/cms-gallery/payload.config'
import { generatePageMetadata, RootPage } from '@payloadcms/next/views'
import type { Metadata } from 'next'
import { connection } from 'next/server'

import { importMap } from '../importMap.js'

type Args = {
  readonly params: Promise<{ segments: string[] }>
  readonly searchParams: Promise<Record<string, string | string[]>>
}

export const generateMetadata = ({ params, searchParams }: Args): Promise<Metadata> =>
  generatePageMetadata({ config, params, searchParams })

/**
 * Every admin screen is the signed-in person's, read at request time: `connection()` says so before
 * Payload checks the session (`initReq` reads the clock to expire it), which Cache Components would
 * otherwise flag as `new Date()` while prerendering.
 */
export default async function Page({ params, searchParams }: Args) {
  await connection()
  return RootPage({ config, importMap, params, searchParams })
}
