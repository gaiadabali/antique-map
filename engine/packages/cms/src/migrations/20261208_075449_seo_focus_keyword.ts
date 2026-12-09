import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "products_locales" ADD COLUMN "seo_focus_keyword" varchar;
  ALTER TABLE "_products_v_locales" ADD COLUMN "version_seo_focus_keyword" varchar;
  ALTER TABLE "pages_locales" ADD COLUMN "seo_focus_keyword" varchar;
  ALTER TABLE "_pages_v_locales" ADD COLUMN "version_seo_focus_keyword" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products_locales" DROP COLUMN "seo_focus_keyword";
  ALTER TABLE "_products_v_locales" DROP COLUMN "version_seo_focus_keyword";
  ALTER TABLE "pages_locales" DROP COLUMN "seo_focus_keyword";
  ALTER TABLE "_pages_v_locales" DROP COLUMN "version_seo_focus_keyword";`)
}
