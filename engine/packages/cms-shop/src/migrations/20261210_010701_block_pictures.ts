import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "leads_status_history" ALTER COLUMN "status" DROP NOT NULL;
  ALTER TABLE "leads_status_history" ALTER COLUMN "at" DROP NOT NULL;
  ALTER TABLE "pages_blocks_steps_steps" ADD COLUMN "image_id" integer;
  ALTER TABLE "pages_blocks_originals" ADD COLUMN "first_image_id" integer;
  ALTER TABLE "pages_blocks_originals" ADD COLUMN "second_image_id" integer;
  ALTER TABLE "pages_blocks_page_hero" ADD COLUMN "image_id" integer;
  ALTER TABLE "pages_blocks_offer" ADD COLUMN "first_image_id" integer;
  ALTER TABLE "pages_blocks_offer" ADD COLUMN "second_image_id" integer;
  ALTER TABLE "_pages_v_blocks_steps_steps" ADD COLUMN "image_id" integer;
  ALTER TABLE "_pages_v_blocks_originals" ADD COLUMN "first_image_id" integer;
  ALTER TABLE "_pages_v_blocks_originals" ADD COLUMN "second_image_id" integer;
  ALTER TABLE "_pages_v_blocks_page_hero" ADD COLUMN "image_id" integer;
  ALTER TABLE "_pages_v_blocks_offer" ADD COLUMN "first_image_id" integer;
  ALTER TABLE "_pages_v_blocks_offer" ADD COLUMN "second_image_id" integer;
  ALTER TABLE "pages_blocks_steps_steps" ADD CONSTRAINT "pages_blocks_steps_steps_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_originals" ADD CONSTRAINT "pages_blocks_originals_first_image_id_media_id_fk" FOREIGN KEY ("first_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_originals" ADD CONSTRAINT "pages_blocks_originals_second_image_id_media_id_fk" FOREIGN KEY ("second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_page_hero" ADD CONSTRAINT "pages_blocks_page_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_offer" ADD CONSTRAINT "pages_blocks_offer_first_image_id_media_id_fk" FOREIGN KEY ("first_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_offer" ADD CONSTRAINT "pages_blocks_offer_second_image_id_media_id_fk" FOREIGN KEY ("second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_steps_steps" ADD CONSTRAINT "_pages_v_blocks_steps_steps_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_originals" ADD CONSTRAINT "_pages_v_blocks_originals_first_image_id_media_id_fk" FOREIGN KEY ("first_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_originals" ADD CONSTRAINT "_pages_v_blocks_originals_second_image_id_media_id_fk" FOREIGN KEY ("second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_page_hero" ADD CONSTRAINT "_pages_v_blocks_page_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_offer" ADD CONSTRAINT "_pages_v_blocks_offer_first_image_id_media_id_fk" FOREIGN KEY ("first_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_offer" ADD CONSTRAINT "_pages_v_blocks_offer_second_image_id_media_id_fk" FOREIGN KEY ("second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_steps_steps_image_idx" ON "pages_blocks_steps_steps" USING btree ("image_id");
  CREATE INDEX "pages_blocks_originals_first_image_idx" ON "pages_blocks_originals" USING btree ("first_image_id");
  CREATE INDEX "pages_blocks_originals_second_image_idx" ON "pages_blocks_originals" USING btree ("second_image_id");
  CREATE INDEX "pages_blocks_page_hero_image_idx" ON "pages_blocks_page_hero" USING btree ("image_id");
  CREATE INDEX "pages_blocks_offer_first_image_idx" ON "pages_blocks_offer" USING btree ("first_image_id");
  CREATE INDEX "pages_blocks_offer_second_image_idx" ON "pages_blocks_offer" USING btree ("second_image_id");
  CREATE INDEX "_pages_v_blocks_steps_steps_image_idx" ON "_pages_v_blocks_steps_steps" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_originals_first_image_idx" ON "_pages_v_blocks_originals" USING btree ("first_image_id");
  CREATE INDEX "_pages_v_blocks_originals_second_image_idx" ON "_pages_v_blocks_originals" USING btree ("second_image_id");
  CREATE INDEX "_pages_v_blocks_page_hero_image_idx" ON "_pages_v_blocks_page_hero" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_offer_first_image_idx" ON "_pages_v_blocks_offer" USING btree ("first_image_id");
  CREATE INDEX "_pages_v_blocks_offer_second_image_idx" ON "_pages_v_blocks_offer" USING btree ("second_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_steps_steps" DROP CONSTRAINT "pages_blocks_steps_steps_image_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_originals" DROP CONSTRAINT "pages_blocks_originals_first_image_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_originals" DROP CONSTRAINT "pages_blocks_originals_second_image_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_page_hero" DROP CONSTRAINT "pages_blocks_page_hero_image_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_offer" DROP CONSTRAINT "pages_blocks_offer_first_image_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_offer" DROP CONSTRAINT "pages_blocks_offer_second_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_steps_steps" DROP CONSTRAINT "_pages_v_blocks_steps_steps_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_originals" DROP CONSTRAINT "_pages_v_blocks_originals_first_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_originals" DROP CONSTRAINT "_pages_v_blocks_originals_second_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_page_hero" DROP CONSTRAINT "_pages_v_blocks_page_hero_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_offer" DROP CONSTRAINT "_pages_v_blocks_offer_first_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_offer" DROP CONSTRAINT "_pages_v_blocks_offer_second_image_id_media_id_fk";
  
  DROP INDEX "pages_blocks_steps_steps_image_idx";
  DROP INDEX "pages_blocks_originals_first_image_idx";
  DROP INDEX "pages_blocks_originals_second_image_idx";
  DROP INDEX "pages_blocks_page_hero_image_idx";
  DROP INDEX "pages_blocks_offer_first_image_idx";
  DROP INDEX "pages_blocks_offer_second_image_idx";
  DROP INDEX "_pages_v_blocks_steps_steps_image_idx";
  DROP INDEX "_pages_v_blocks_originals_first_image_idx";
  DROP INDEX "_pages_v_blocks_originals_second_image_idx";
  DROP INDEX "_pages_v_blocks_page_hero_image_idx";
  DROP INDEX "_pages_v_blocks_offer_first_image_idx";
  DROP INDEX "_pages_v_blocks_offer_second_image_idx";
  ALTER TABLE "leads_status_history" ALTER COLUMN "status" SET NOT NULL;
  ALTER TABLE "leads_status_history" ALTER COLUMN "at" SET NOT NULL;
  ALTER TABLE "pages_blocks_steps_steps" DROP COLUMN "image_id";
  ALTER TABLE "pages_blocks_originals" DROP COLUMN "first_image_id";
  ALTER TABLE "pages_blocks_originals" DROP COLUMN "second_image_id";
  ALTER TABLE "pages_blocks_page_hero" DROP COLUMN "image_id";
  ALTER TABLE "pages_blocks_offer" DROP COLUMN "first_image_id";
  ALTER TABLE "pages_blocks_offer" DROP COLUMN "second_image_id";
  ALTER TABLE "_pages_v_blocks_steps_steps" DROP COLUMN "image_id";
  ALTER TABLE "_pages_v_blocks_originals" DROP COLUMN "first_image_id";
  ALTER TABLE "_pages_v_blocks_originals" DROP COLUMN "second_image_id";
  ALTER TABLE "_pages_v_blocks_page_hero" DROP COLUMN "image_id";
  ALTER TABLE "_pages_v_blocks_offer" DROP COLUMN "first_image_id";
  ALTER TABLE "_pages_v_blocks_offer" DROP COLUMN "second_image_id";`)
}
