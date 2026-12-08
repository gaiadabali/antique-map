import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "pages_blocks_story" ADD COLUMN "first_image_id" integer;
  ALTER TABLE "pages_blocks_story" ADD COLUMN "second_image_id" integer;
  ALTER TABLE "_pages_v_blocks_story" ADD COLUMN "first_image_id" integer;
  ALTER TABLE "_pages_v_blocks_story" ADD COLUMN "second_image_id" integer;
  ALTER TABLE "pages_blocks_story" ADD CONSTRAINT "pages_blocks_story_first_image_id_media_id_fk" FOREIGN KEY ("first_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_story" ADD CONSTRAINT "pages_blocks_story_second_image_id_media_id_fk" FOREIGN KEY ("second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_story" ADD CONSTRAINT "_pages_v_blocks_story_first_image_id_media_id_fk" FOREIGN KEY ("first_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_story" ADD CONSTRAINT "_pages_v_blocks_story_second_image_id_media_id_fk" FOREIGN KEY ("second_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_story_first_image_idx" ON "pages_blocks_story" USING btree ("first_image_id");
  CREATE INDEX "pages_blocks_story_second_image_idx" ON "pages_blocks_story" USING btree ("second_image_id");
  CREATE INDEX "_pages_v_blocks_story_first_image_idx" ON "_pages_v_blocks_story" USING btree ("first_image_id");
  CREATE INDEX "_pages_v_blocks_story_second_image_idx" ON "_pages_v_blocks_story" USING btree ("second_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_story" DROP CONSTRAINT "pages_blocks_story_first_image_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_story" DROP CONSTRAINT "pages_blocks_story_second_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_story" DROP CONSTRAINT "_pages_v_blocks_story_first_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_story" DROP CONSTRAINT "_pages_v_blocks_story_second_image_id_media_id_fk";
  
  DROP INDEX "pages_blocks_story_first_image_idx";
  DROP INDEX "pages_blocks_story_second_image_idx";
  DROP INDEX "_pages_v_blocks_story_first_image_idx";
  DROP INDEX "_pages_v_blocks_story_second_image_idx";
  ALTER TABLE "pages_blocks_story" DROP COLUMN "first_image_id";
  ALTER TABLE "pages_blocks_story" DROP COLUMN "second_image_id";
  ALTER TABLE "_pages_v_blocks_story" DROP COLUMN "first_image_id";
  ALTER TABLE "_pages_v_blocks_story" DROP COLUMN "second_image_id";`)
}
