import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   CREATE TABLE "pages_blocks_same_day_promo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_wall_decor_rail" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_latest_articles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_home_stores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_same_day_promo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_wall_decor_rail" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_latest_articles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_home_stores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"background" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "pages_blocks_home_hero" ADD COLUMN "picture_background" varchar;
  ALTER TABLE "_pages_v_blocks_home_hero" ADD COLUMN "picture_background" varchar;
  ALTER TABLE "pages_blocks_same_day_promo" ADD CONSTRAINT "pages_blocks_same_day_promo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_wall_decor_rail" ADD CONSTRAINT "pages_blocks_wall_decor_rail_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_latest_articles" ADD CONSTRAINT "pages_blocks_latest_articles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_home_stores" ADD CONSTRAINT "pages_blocks_home_stores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_same_day_promo" ADD CONSTRAINT "_pages_v_blocks_same_day_promo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_wall_decor_rail" ADD CONSTRAINT "_pages_v_blocks_wall_decor_rail_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_latest_articles" ADD CONSTRAINT "_pages_v_blocks_latest_articles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_home_stores" ADD CONSTRAINT "_pages_v_blocks_home_stores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_same_day_promo_order_idx" ON "pages_blocks_same_day_promo" USING btree ("_order");
  CREATE INDEX "pages_blocks_same_day_promo_parent_id_idx" ON "pages_blocks_same_day_promo" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_same_day_promo_path_idx" ON "pages_blocks_same_day_promo" USING btree ("_path");
  CREATE INDEX "pages_blocks_wall_decor_rail_order_idx" ON "pages_blocks_wall_decor_rail" USING btree ("_order");
  CREATE INDEX "pages_blocks_wall_decor_rail_parent_id_idx" ON "pages_blocks_wall_decor_rail" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_wall_decor_rail_path_idx" ON "pages_blocks_wall_decor_rail" USING btree ("_path");
  CREATE INDEX "pages_blocks_latest_articles_order_idx" ON "pages_blocks_latest_articles" USING btree ("_order");
  CREATE INDEX "pages_blocks_latest_articles_parent_id_idx" ON "pages_blocks_latest_articles" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_latest_articles_path_idx" ON "pages_blocks_latest_articles" USING btree ("_path");
  CREATE INDEX "pages_blocks_home_stores_order_idx" ON "pages_blocks_home_stores" USING btree ("_order");
  CREATE INDEX "pages_blocks_home_stores_parent_id_idx" ON "pages_blocks_home_stores" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_home_stores_path_idx" ON "pages_blocks_home_stores" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_same_day_promo_order_idx" ON "_pages_v_blocks_same_day_promo" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_same_day_promo_parent_id_idx" ON "_pages_v_blocks_same_day_promo" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_same_day_promo_path_idx" ON "_pages_v_blocks_same_day_promo" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_wall_decor_rail_order_idx" ON "_pages_v_blocks_wall_decor_rail" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_wall_decor_rail_parent_id_idx" ON "_pages_v_blocks_wall_decor_rail" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_wall_decor_rail_path_idx" ON "_pages_v_blocks_wall_decor_rail" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_latest_articles_order_idx" ON "_pages_v_blocks_latest_articles" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_latest_articles_parent_id_idx" ON "_pages_v_blocks_latest_articles" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_latest_articles_path_idx" ON "_pages_v_blocks_latest_articles" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_home_stores_order_idx" ON "_pages_v_blocks_home_stores" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_home_stores_parent_id_idx" ON "_pages_v_blocks_home_stores" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_home_stores_path_idx" ON "_pages_v_blocks_home_stores" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_same_day_promo" CASCADE;
  DROP TABLE "pages_blocks_wall_decor_rail" CASCADE;
  DROP TABLE "pages_blocks_latest_articles" CASCADE;
  DROP TABLE "pages_blocks_home_stores" CASCADE;
  DROP TABLE "_pages_v_blocks_same_day_promo" CASCADE;
  DROP TABLE "_pages_v_blocks_wall_decor_rail" CASCADE;
  DROP TABLE "_pages_v_blocks_latest_articles" CASCADE;
  DROP TABLE "_pages_v_blocks_home_stores" CASCADE;
  ALTER TABLE "pages_blocks_home_hero" DROP COLUMN "picture_background";
  ALTER TABLE "_pages_v_blocks_home_hero" DROP COLUMN "picture_background";`)
}
