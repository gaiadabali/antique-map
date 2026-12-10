/**
 * The admin says "language" where Payload says "locale" (the owner, 2026-12-10: "locale" confused
 * the editors). Payload's own words for its language switcher, publishing per language and copying
 * between languages, overridden in both admin languages; every other word stays Payload's.
 */
export const LANGUAGE_WORDS = {
  en: {
    error: {
      localesNotSaved_one: 'The following language could not be saved:',
      localesNotSaved_other: 'The following languages could not be saved:',
    },
    general: {
      allLocales: 'All languages',
      fallbackToDefaultLocale: 'Fall back to the default language',
      locale: 'Language',
      locales: 'Languages',
    },
    localization: {
      cannotCopySameLocale: 'Cannot copy to the same language',
      copyToLocale: 'Copy to language',
      localeToPublish: 'Language to publish',
      selectedLocales: 'Selected languages',
      selectLocaleToCopy: 'Select the language to copy',
      selectLocaleToDuplicate: 'Select the languages to duplicate',
    },
    version: {
      publishAllLocales: 'Publish all languages',
      selectLocales: 'Select languages to display',
      showLocales: 'Show languages:',
    },
  },
  id: {
    error: {
      localesNotSaved_one: 'Bahasa berikut tidak dapat disimpan:',
      localesNotSaved_other: 'Bahasa-bahasa berikut tidak dapat disimpan:',
    },
    general: {
      allLocales: 'Semua bahasa',
      fallbackToDefaultLocale: 'Kembali ke bahasa default',
      locale: 'Bahasa',
      locales: 'Bahasa',
    },
    localization: {
      cannotCopySameLocale: 'Tidak dapat menyalin ke bahasa yang sama',
      copyToLocale: 'Salin ke bahasa',
      localeToPublish: 'Bahasa yang dipublikasikan',
      selectedLocales: 'Bahasa yang dipilih',
      selectLocaleToCopy: 'Pilih bahasa untuk disalin',
      selectLocaleToDuplicate: 'Pilih bahasa untuk diduplikasi',
    },
    version: {
      publishAllLocales: 'Publikasikan semua bahasa',
      selectLocales: 'Pilih bahasa untuk ditampilkan',
      showLocales: 'Tampilkan bahasa:',
    },
  },
} as const
