import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "pages_blocks_home_hero" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_category_rail" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_product_rail" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_steps" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_story" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_originals" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_page_hero" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_fact_strip" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_offer" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_enquiry" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_partner_sign_in" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_text" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_image_text" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_faq" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_call_to_action" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_store_directory" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_video" ADD COLUMN "background" varchar;
  ALTER TABLE "pages_blocks_document_link" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_home_hero" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_category_rail" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_product_rail" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_steps" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_story" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_originals" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_page_hero" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_fact_strip" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_offer" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_enquiry" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_partner_sign_in" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_text" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_image_text" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_faq" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_call_to_action" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_store_directory" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_video" ADD COLUMN "background" varchar;
  ALTER TABLE "_pages_v_blocks_document_link" ADD COLUMN "background" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_home_hero" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_category_rail" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_product_rail" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_steps" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_story" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_originals" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_page_hero" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_fact_strip" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_offer" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_enquiry" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_partner_sign_in" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_text" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_image_text" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_faq" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_call_to_action" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_store_directory" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_video" DROP COLUMN "background";
  ALTER TABLE "pages_blocks_document_link" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_home_hero" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_category_rail" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_product_rail" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_steps" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_story" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_originals" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_page_hero" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_fact_strip" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_offer" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_enquiry" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_partner_sign_in" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_text" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_image_text" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_faq" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_call_to_action" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_store_directory" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_video" DROP COLUMN "background";
  ALTER TABLE "_pages_v_blocks_document_link" DROP COLUMN "background";`)
}
