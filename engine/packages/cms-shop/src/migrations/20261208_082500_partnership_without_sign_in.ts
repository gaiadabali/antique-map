import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

/**
 * The partnership page ends without the partners' sign-in box (the owner's feedback of
 * 2026-12-08: "remove the section Sign in to your prices"). A data change only — the block type
 * stays in the page builder for the owner to add back. Every placed sign-in block is taken off the
 * page and off its saved versions (a version's draft is what the editor opens); their locale rows
 * go with them (`ON DELETE cascade`).
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  await db.execute(sql`DELETE FROM "pages_blocks_partner_sign_in"`)
  await db.execute(sql`DELETE FROM "_pages_v_blocks_partner_sign_in"`)
}

/** The removed blocks are not put back: the owner adds the block again in the page builder. */
export async function down(_args: MigrateDownArgs): Promise<void> {}
