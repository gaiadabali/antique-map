import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "categories" ADD COLUMN "seo_image_id" integer;
  ALTER TABLE "categories_locales" ADD COLUMN "seo_focus_keyword" varchar;
  ALTER TABLE "_categories_v" ADD COLUMN "version_seo_image_id" integer;
  ALTER TABLE "_categories_v_locales" ADD COLUMN "version_seo_focus_keyword" varchar;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_categories_v" ADD CONSTRAINT "_categories_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "categories_seo_seo_image_idx" ON "categories" USING btree ("seo_image_id");
  CREATE INDEX "_categories_v_version_seo_version_seo_image_idx" ON "_categories_v" USING btree ("version_seo_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categories" DROP CONSTRAINT "categories_seo_image_id_media_id_fk";
  
  ALTER TABLE "_categories_v" DROP CONSTRAINT "_categories_v_version_seo_image_id_media_id_fk";
  
  DROP INDEX "categories_seo_seo_image_idx";
  DROP INDEX "_categories_v_version_seo_version_seo_image_idx";
  ALTER TABLE "categories" DROP COLUMN "seo_image_id";
  ALTER TABLE "categories_locales" DROP COLUMN "seo_focus_keyword";
  ALTER TABLE "_categories_v" DROP COLUMN "version_seo_image_id";
  ALTER TABLE "_categories_v_locales" DROP COLUMN "version_seo_focus_keyword";`)
}
