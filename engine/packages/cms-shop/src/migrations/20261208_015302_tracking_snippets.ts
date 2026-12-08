import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "shop_tracking_head_snippet" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_tracking_body_snippet" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "shop_tracking_head_snippet";
  ALTER TABLE "site_settings" DROP COLUMN "shop_tracking_body_snippet";`)
}
