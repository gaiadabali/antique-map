import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`
   ALTER TABLE "pages" ALTER COLUMN "site" SET DEFAULT 'shop';
  ALTER TABLE "_pages_v" ALTER COLUMN "version_site" SET DEFAULT 'shop';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ALTER COLUMN "site" DROP DEFAULT;
  ALTER TABLE "_pages_v" ALTER COLUMN "version_site" DROP DEFAULT;`)
}
