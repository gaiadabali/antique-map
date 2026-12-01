/** A CMS page at its own slug (`/about`, `/visit`). The gallery's pages are `@engine/gallery-site`'s, which today's app draws too until phase 26 (TASKS.md 25.3); the proxy rewrites the public address here, without today's `/gallery` prefix. */
export { default, generateMetadata } from '@engine/gallery-site/pages/cms-page'
