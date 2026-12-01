/**
 * The gallery CMS's real-database tests (`pnpm --filter @engine/cms-gallery test:db`, TASKS.md
 * 25.1.c): every `*.db.test.ts` of this package, on Postgres at `CMS_TEST_POSTGRES_URL`, each file in
 * a database of its own named `indies_gallery_…`, cloned from the gallery's own template databases
 * (one migrated by its migrations, one pushed from its config — `./src/db/test-templates`). Its unit
 * tests run with every package's in the root config's `packages` project.
 */
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    name: 'db-gallery',
    include: ['src/**/*.db.test.{ts,tsx}'],
    exclude: ['**/node_modules/**'],
    globalSetup: ['src/db/test-templates.global-setup.test-support.ts'],
  },
})
