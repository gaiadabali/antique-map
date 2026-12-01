import { appHealthRoute } from '@engine/http/health'

// The gallery's own boot check: it needs none of the shop's secrets (ORDER_LINK_KEY).
export const GET = appHealthRoute('gallery')
