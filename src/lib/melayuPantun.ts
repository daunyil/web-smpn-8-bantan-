export type PantunTheme =
  | 'Ilmu'
  | 'Adab'
  | 'Literasi'
  | 'Guru'
  | 'Pesisir Bantan'
  | 'Kebersamaan';

export interface MelayuPantun {
  id: string;
  theme: PantunTheme;
  lines: [string, string, string, string];
  isCustom?: boolean;
}

export const MELAYU_PANTUN_BANK: readonly MelayuPantun[] = [
  {
    id: 'pantun-01',
    theme: 'Pesisir Bantan',
    lines: [
      'Berlayar sampan ke Desa Muntai,',
      'Membawa sauh di kala pagi.',
      'Tekun belajar janganlah lalai,',
      'Ilmu yang suci terus dibagi.',
    ],
  },
  {
    id: 'pantun-02',
    theme: 'Literasi',
    lines: [
      'Bunga melati di tepi laman,',
      'Harum semerbak ditiup bayu.',
      'Gemar membaca sepanjang zaman,',
      'Terang pikiran secerah waktu.',
    ],
  },
  {
    id: 'pantun-03',
    theme: 'Adab',
    lines: [
      'Elok rupa pohon cemara,',
      'Tumbuh rimbun di tepi pantai.',
      'Tutur kata dijaga mesra,',
      'Budi pekerti selalu ramai.',
    ],
  },
  {
    id: 'pantun-04',
    theme: 'Guru',
    lines: [
      'Kain tenun benang berkilau,',
      'Disulam rapi oleh pengrajin.',
      'Jasa guru bak suluh pulau,',
      'Membimbing murid tekun dan rajin.',
    ],
  },
  {
    id: 'pantun-05',
    theme: 'Pesisir Bantan',
    lines: [
      'Ombak kecil menyapa karang,',
      'Burung camar terbang ke barat.',
      'Niat suci janganlah bimbang,',
      'Kelak berguna dunia akhirat.',
    ],
  },
  {
    id: 'pantun-06',
    theme: 'Literasi',
    lines: [
      'Pergi ke pasar membeli pena,',
      'Beli pula sekeping kertas.',
      'Buku dibaca jiwa merdeka,',
      'Wawasan luas langkah pun cerdas.',
    ],
  },
  {
    id: 'pantun-07',
    theme: 'Adab',
    lines: [
      'Buah mangga di atas meja,',
      'Manis rasanya sungguh sedap.',
      'Hormati tua sayangi muda,',
      'Itulah tanda insan beradab.',
    ],
  },
  {
    id: 'pantun-08',
    theme: 'Ilmu',
    lines: [
      'Anak ikan berenang tenang,',
      'Di balik akar pohon bakau.',
      'Menuntut ilmu hati pun senang,',
      'Masa depan takkanlah risau.',
    ],
  },
  {
    id: 'pantun-09',
    theme: 'Pesisir Bantan',
    lines: [
      'Dari Bengkalis pergi ke Siak,',
      'Singgah sejenak di rumah papan.',
      'Jaga laut jangan dirusak,',
      'Warisan indah masa depan.',
    ],
  },
  {
    id: 'pantun-10',
    theme: 'Guru',
    lines: [
      'Cahaya mentari menyinari bumi,',
      'Embun pagi hilang berlalu.',
      'Ilmu mengalir tiada henti,',
      'Berkat doa seorang guru.',
    ],
  },
  {
    id: 'pantun-11',
    theme: 'Ilmu',
    lines: [
      'Ayam berkokok menyambut fajar,',
      'Tanda hari telah berganti.',
      'Bangun pagi siap belajar,',
      'Disiplin diri kunci berprestasi.',
    ],
  },
  {
    id: 'pantun-12',
    theme: 'Kebersamaan',
    lines: [
      'Anyam tikar dari mengkuang,',
      'Duduk bersila di atas balai.',
      'Gotong royong hati pun lapang,',
      'Kerja berat terasa damai.',
    ],
  },
  {
    id: 'pantun-13',
    theme: 'Literasi',
    lines: [
      'Burung tempua membuat sarang,',
      'Tinggi nian di dahan ara.',
      'Tulis kisah dengan terang,',
      'Menjadi karya sepanjang masa.',
    ],
  },
  {
    id: 'pantun-14',
    theme: 'Adab',
    lines: [
      'Air pasang di muara sungai,',
      'Sampan kecil ditambat erat.',
      'Ucap salam tutur pun damai,',
      'Hati rukun membawa berkat.',
    ],
  },
  {
    id: 'pantun-15',
    theme: 'Ilmu',
    lines: [
      'Pohon nipah di tepi paya,',
      'Daunnya hijau indah dipandang.',
      'Ilmu itu harta mulia,',
      'Membuat hidup jadi terpandang.',
    ],
  },
  {
    id: 'pantun-16',
    theme: 'Guru',
    lines: [
      'Tanak nasi di atas tungku,',
      'Harum tercium sampai ke ruang.',
      'Terima kasih bapak ibu guru,',
      'Pelita ilmu takkanlah hilang.',
    ],
  },
  {
    id: 'pantun-17',
    theme: 'Pesisir Bantan',
    lines: [
      'Angin timur bertiup kencang,',
      'Membawa aroma laut yang biru.',
      'Dari Bantan cita menjulang,',
      'Membawa nama harum selalu.',
    ],
  },
  {
    id: 'pantun-18',
    theme: 'Literasi',
    lines: [
      'Duduk santai di bawah rindang,',
      'Sambil meneguk air kelapa.',
      'Sajak Melayu terus dikenang,',
      'Warisan indah jangan dilupa.',
    ],
  },
  {
    id: 'pantun-19',
    theme: 'Adab',
    lines: [
      'Kain songket berbenang emas,',
      'Dipakai elok di hari raya.',
      'Bicara jujur hati pun ikhlas,',
      'Dipercaya kawan di mana saja.',
    ],
  },
  {
    id: 'pantun-20',
    theme: 'Pesisir Bantan',
    lines: [
      'Sungguh indah pulau Bengkalis,',
      'Udara pagi sejuk terasa.',
      'Rajin membaca gemar menulis,',
      'Jadilah bintang harapan bangsa.',
    ],
  },
  {
    id: 'pantun-21',
    theme: 'Kebersamaan',
    lines: [
      'Tanam bakau menahan ombak,',
      'Agar pesisir tetap terjaga.',
      'Sekolah bersih hati semarak,',
      'Nyaman belajar segenap warga.',
    ],
  },
  {
    id: 'pantun-22',
    theme: 'Kebersamaan',
    lines: [
      'Petik rambutan manis rasanya,',
      'Dibagi rata bersama kawan.',
      'Rukun berteman indah jadinya,',
      'Suka dan duka jadi ringan.',
    ],
  },
  {
    id: 'pantun-23',
    theme: 'Ilmu',
    lines: [
      'Berlayar kapal membawa layar,',
      'Mengarung samudra dengan berani.',
      'Jadilah insan gigih belajar,',
      'Menuntun negeri penuh harmoni.',
    ],
  },
  {
    id: 'pantun-24',
    theme: 'Ilmu',
    lines: [
      'Senja merona di ufuk barat,',
      'Lampu dermaga terang menyala.',
      'Doa restu selalu melekat,',
      'Wujudkan mimpi penuh pahala.',
    ],
  },
] as const;

export function getDayOfYear(date: Date = new Date()): number {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffMs = current.getTime() - startOfYear.getTime();
  return Math.max(1, Math.floor(diffMs / 86_400_000));
}

export function parseCustomPantun(raw?: string): MelayuPantun | null {
  if (!raw) return null;
  const cleanedLines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);

  if (cleanedLines.length < 2) return null;

  return {
    id: 'custom-cms',
    theme: 'Pesisir Bantan',
    lines: [
      cleanedLines[0] ?? '',
      cleanedLines[1] ?? '',
      cleanedLines[2] ?? '',
      cleanedLines[3] ?? '',
    ],
    isCustom: true,
  };
}

export function getDailyPantunIndex(date: Date = new Date()): number {
  return getDayOfYear(date) % MELAYU_PANTUN_BANK.length;
}

export function getDailyPantun(
  date: Date = new Date(),
  featuredPantun?: string
): MelayuPantun {
  const custom = parseCustomPantun(featuredPantun);
  if (custom) return custom;
  return MELAYU_PANTUN_BANK[getDailyPantunIndex(date)];
}

export function formatPantunCopyText(pantun: MelayuPantun): string {
  const body = pantun.lines.filter(Boolean).join('\n');
  return `${body}\n\n— Pojok Pantun Melayu · SMPN 8 Bantan`;
}
