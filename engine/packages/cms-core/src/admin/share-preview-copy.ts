/** The share preview's words (`./share-preview.jsx`), in both admin languages. */
type Bilingual = { readonly en: string; readonly id: string }

const COPY = {
  heading: { en: 'Share preview', id: 'Pratinjau saat dibagikan' },
  help: {
    en: 'How a link to this looks on WhatsApp, Facebook or X, as the fields above stand. Saved changes show on the next share; apps may keep an old card for a while.',
    id: 'Tampilan tautan ini di WhatsApp, Facebook atau X, sesuai isian di atas. Perubahan yang disimpan tampil saat dibagikan berikutnya; aplikasi bisa menyimpan kartu lama untuk sementara.',
  },
  standIn: { en: 'From', id: 'Dari' },
  ownTitle: { en: 'the name or title', id: 'nama atau judul' },
  ownDescription: { en: 'the first words', id: 'kalimat pertama' },
  ownImage: { en: 'the first picture', id: 'gambar pertama' },
  siteCard: { en: 'the site’s own card', id: 'kartu situs' },
  untitled: { en: 'No title yet', id: 'Belum ada judul' },
  noDescription: { en: 'No description yet', id: 'Belum ada deskripsi' },
  pictureAlt: { en: 'The sharing picture', id: 'Gambar yang dibagikan' },
  keywordHeading: { en: 'Focus keyword', id: 'Kata kunci utama' },
  keyword_title: { en: 'In the title', id: 'Di judul' },
  keyword_description: { en: 'In the description', id: 'Di deskripsi' },
  keyword_address: { en: 'In the address', id: 'Di alamat' },
  keywordFound: { en: 'yes', id: 'ya' },
  keywordMissing: { en: 'not yet', id: 'belum' },
} as const satisfies Record<string, Bilingual>

export type ShareCopyKey = keyof typeof COPY

export function shareCopy(key: ShareCopyKey, language: unknown): string {
  return language === 'id' ? COPY[key].id : COPY[key].en
}
