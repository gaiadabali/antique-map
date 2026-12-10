import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

// The newsletter moves from Mailchimp to Brevo (the owner, 2026-12-10): the Mailchimp columns go
// (a Mailchimp key is no Brevo key), the Brevo ones come. Generated in two steps (drop, then add)
// so the generator never asked whether a column was renamed.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`

   ALTER TABLE "site_settings" DROP COLUMN "shop_mailchimp_api_key";
  ALTER TABLE "site_settings" DROP COLUMN "shop_mailchimp_api_key_hint";
  ALTER TABLE "site_settings" DROP COLUMN "shop_mailchimp_remove_api_key";
  ALTER TABLE "site_settings" DROP COLUMN "shop_mailchimp_api_key_sealed";
  ALTER TABLE "site_settings" DROP COLUMN "shop_mailchimp_audience_id";
  ALTER TABLE "site_settings" DROP COLUMN "shop_mailchimp_double_opt_in";

   ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_api_key" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_api_key_hint" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_remove_api_key" boolean;
  ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_api_key_sealed" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_list_id" numeric;
  ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_double_opt_in" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_template_id" numeric;
  ALTER TABLE "site_settings" ADD COLUMN "shop_brevo_redirect_url" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`

   ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_api_key";
  ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_api_key_hint";
  ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_remove_api_key";
  ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_api_key_sealed";
  ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_list_id";
  ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_double_opt_in";
  ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_template_id";
  ALTER TABLE "site_settings" DROP COLUMN "shop_brevo_redirect_url";

   ALTER TABLE "site_settings" ADD COLUMN "shop_mailchimp_api_key" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_mailchimp_api_key_hint" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_mailchimp_remove_api_key" boolean;
  ALTER TABLE "site_settings" ADD COLUMN "shop_mailchimp_api_key_sealed" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_mailchimp_audience_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "shop_mailchimp_double_opt_in" boolean DEFAULT true;`)
}
