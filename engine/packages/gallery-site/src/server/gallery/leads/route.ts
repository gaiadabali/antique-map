/**
 * `POST /api/x/leads` (5.3.c): the gallery's lead forms' mount, shared by both apps that serve the
 * gallery (today's until phase 26, the gallery's own — TASKS.md 25.4). The handler does the work;
 * this resolves the process's lead dependencies on the first request (`@engine/site/leads/deps`,
 * on the app's own CMS through `@engine/cms/instance`) and answers a failure the handler did not
 * expect with a plain 503 — never a stack, a key or the request body.
 */
import 'server-only'

import { leadDeps } from '@engine/site/leads/deps'

import { handleLeadPost } from './handler'
import { LeadIdempotency } from './idempotency'

const idempotency = new LeadIdempotency()

export async function POST(request: Request): Promise<Response> {
  try {
    return await handleLeadPost(request, await leadDeps(), idempotency)
  } catch (error) {
    console.error(
      `[leads] ${new URL(request.url).pathname} failed: ${error instanceof Error ? error.name : 'error'}`,
    )
    return new Response(JSON.stringify({ error: 'unavailable' }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    })
  }
}
