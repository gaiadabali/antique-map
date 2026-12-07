import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   CREATE TYPE "public"."enum_shop_header_main_menu_section" AS ENUM('browse', 'collection', 'stores', 'articles', 'partnership', 'search', 'tracking', 'home');
  CREATE TYPE "public"."enum_shop_header_announcement_link_section" AS ENUM('browse', 'collection', 'stores', 'articles', 'partnership', 'search', 'tracking', 'home');
  CREATE TYPE "public"."enum_shop_footer_footer_columns_links_section" AS ENUM('browse', 'collection', 'stores', 'articles', 'partnership', 'search', 'tracking', 'home');
  ALTER TYPE "public"."enum_shop_header_main_menu_target" ADD VALUE 'section' BEFORE 'page';
  ALTER TYPE "public"."enum_shop_header_announcement_link_target" ADD VALUE 'section' BEFORE 'page';
  ALTER TYPE "public"."enum_shop_footer_footer_columns_links_target" ADD VALUE 'section' BEFORE 'page';
  ALTER TABLE "shop_header_main_menu" ADD COLUMN "section" "enum_shop_header_main_menu_section";
  ALTER TABLE "shop_header" ADD COLUMN "announcement_link_section" "enum_shop_header_announcement_link_section";
  ALTER TABLE "shop_footer_footer_columns_links" ADD COLUMN "section" "enum_shop_footer_footer_columns_links_section";
  ALTER TABLE "shop_footer_locales" ADD COLUMN "contact_title" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_header_main_menu" ALTER COLUMN "target" SET DATA TYPE text;
  ALTER TABLE "shop_header_main_menu" ALTER COLUMN "target" SET DEFAULT 'page'::text;
  DROP TYPE "public"."enum_shop_header_main_menu_target";
  CREATE TYPE "public"."enum_shop_header_main_menu_target" AS ENUM('page', 'category', 'product', 'url');
  ALTER TABLE "shop_header_main_menu" ALTER COLUMN "target" SET DEFAULT 'page'::"public"."enum_shop_header_main_menu_target";
  ALTER TABLE "shop_header_main_menu" ALTER COLUMN "target" SET DATA TYPE "public"."enum_shop_header_main_menu_target" USING "target"::"public"."enum_shop_header_main_menu_target";
  ALTER TABLE "shop_header" ALTER COLUMN "announcement_link_target" SET DATA TYPE text;
  DROP TYPE "public"."enum_shop_header_announcement_link_target";
  CREATE TYPE "public"."enum_shop_header_announcement_link_target" AS ENUM('page', 'category', 'product', 'url');
  ALTER TABLE "shop_header" ALTER COLUMN "announcement_link_target" SET DATA TYPE "public"."enum_shop_header_announcement_link_target" USING "announcement_link_target"::"public"."enum_shop_header_announcement_link_target";
  ALTER TABLE "shop_footer_footer_columns_links" ALTER COLUMN "target" SET DATA TYPE text;
  ALTER TABLE "shop_footer_footer_columns_links" ALTER COLUMN "target" SET DEFAULT 'page'::text;
  DROP TYPE "public"."enum_shop_footer_footer_columns_links_target";
  CREATE TYPE "public"."enum_shop_footer_footer_columns_links_target" AS ENUM('page', 'category', 'product', 'url');
  ALTER TABLE "shop_footer_footer_columns_links" ALTER COLUMN "target" SET DEFAULT 'page'::"public"."enum_shop_footer_footer_columns_links_target";
  ALTER TABLE "shop_footer_footer_columns_links" ALTER COLUMN "target" SET DATA TYPE "public"."enum_shop_footer_footer_columns_links_target" USING "target"::"public"."enum_shop_footer_footer_columns_links_target";
  ALTER TABLE "shop_header_main_menu" DROP COLUMN "section";
  ALTER TABLE "shop_header" DROP COLUMN "announcement_link_section";
  ALTER TABLE "shop_footer_footer_columns_links" DROP COLUMN "section";
  ALTER TABLE "shop_footer_locales" DROP COLUMN "contact_title";
  DROP TYPE "public"."enum_shop_header_main_menu_section";
  DROP TYPE "public"."enum_shop_header_announcement_link_section";
  DROP TYPE "public"."enum_shop_footer_footer_columns_links_section";`)
}
