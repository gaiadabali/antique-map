import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "shop_promo_background" varchar;
  ALTER TABLE "shop_header" ADD COLUMN "background" varchar;
  ALTER TABLE "shop_footer" ADD COLUMN "background" varchar;
  ALTER TABLE "shop_footer" ADD COLUMN "bar_background" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "shop_promo_background";
  ALTER TABLE "shop_header" DROP COLUMN "background";
  ALTER TABLE "shop_footer" DROP COLUMN "background";
  ALTER TABLE "shop_footer" DROP COLUMN "bar_background";`)
}
