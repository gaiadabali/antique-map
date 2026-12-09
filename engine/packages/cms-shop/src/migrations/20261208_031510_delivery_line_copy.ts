import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

/**
 * The product page shows no delivery line by default any more (the owner's feedback of 2026-12-08:
 * first "remove the repeated free delivery above Rp 500.000", then "remove the line"). A data
 * change only — the schema is as before, the field stays for the owner to fill if they want one.
 * Only a line still holding a default's words is emptied; a line the owner wrote stays as written.
 */
const DEFAULTS = {
  en: [
    'Sent from the nearest store by Gojek or Grab. The fee shows at checkout once you drop a pin — free over {freeOver}.',
    'Sent from the nearest store by Gojek or Grab. The fee shows at checkout once you drop a pin.',
  ],
  id: [
    'Dikirim dari toko terdekat lewat Gojek atau Grab. Biayanya muncul saat checkout setelah Anda pasang pin — gratis di atas {freeOver}.',
    'Dikirim dari toko terdekat lewat Gojek atau Grab. Biayanya muncul saat checkout setelah Anda pasang pin.',
  ],
} as const

const COLUMN = sql.raw('"shop_product_page_delivery_line"')

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`SET LOCAL lock_timeout = '5s'`)
  for (const words of [...DEFAULTS.en, ...DEFAULTS.id]) {
    await db.execute(
      sql`UPDATE "site_settings_locales" SET ${COLUMN} = NULL WHERE ${COLUMN} = ${words}`,
    )
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const [locale, words] of [
    ['en', DEFAULTS.en[0]],
    ['id', DEFAULTS.id[0]],
  ] as const) {
    await db.execute(
      sql`UPDATE "site_settings_locales" SET ${COLUMN} = ${words} WHERE ${COLUMN} IS NULL AND "_locale" = ${locale}`,
    )
  }
}
