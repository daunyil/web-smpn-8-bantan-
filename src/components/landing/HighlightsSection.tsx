import React from 'react';
import { BookOpen, ExternalLink } from 'lucide-react';
import type { PublicBootstrapPayload, SiteSettings } from '../../types/cms';
import type { GalleryItem } from '../../types/public';
import { RevealSection, SafeImage, StaggerGrid } from './landingPrimitives';

interface HighlightsSectionProps {
  settings: SiteSettings;
  gallery: GalleryItem[];
  stats: PublicBootstrapPayload['stats'];
  onOpenLightbox: (item: GalleryItem) => void;
  surfaceTone?: 'alt' | 'base';
}

export const HighlightsSection: React.FC<HighlightsSectionProps> = ({
  settings,
  gallery,
  stats,
  onOpenLightbox,
  surfaceTone = 'alt',
}) => {
  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'bg-[#F3F6FA]';
  const cardSurface =
    surfaceTone === 'base'
      ? 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.05]'
      : 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04]';

  const sibiUrl =
    settings.kubukuUrl && !/kubuku/i.test(settings.kubukuUrl)
      ? settings.kubukuUrl
      : 'https://buku.kemendikdasmen.go.id/katalog';

  return (
    <RevealSection id="profil" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-sm font-bold text-bantan">Profil & Keunggulan</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
              Ruang Tumbuh yang Nyaman, Asri & Melek Digital
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 max-w-sm">
            Kombinasi pendampingan kelas personal, perpustakaan buku digital resmi SIBI Kemendikdasmen, dan pembinaan karakter pesisir Bantan.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* Left Featured Campus Showcase Card */}
          <button
            type="button"
            onClick={() => gallery[0] && onOpenLightbox(gallery[0])}
            className={`lg:col-span-6 group relative rounded-2xl overflow-hidden min-h-[280px] lg:min-h-[360px] text-left shadow-sm shadow-ocean/[0.06] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan focus-visible:ring-offset-2 cursor-pointer ${
              surfaceTone === 'base' ? 'ring-1 ring-ocean/[0.05]' : ''
            }`}
          >
            <SafeImage
              src={gallery[0]?.photo || settings.heroImage}
              alt="Gedung dan halaman asri SMPN 8 Bantan"
              fallbackLabel="SMPN 8 Bantan"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ocean/95 via-ocean/45 to-ocean/10" />
            <div className="relative z-10 h-full p-5 sm:p-6 flex flex-col justify-end text-white">
              <span className="text-xs font-bold text-gold mb-1.5">
                Lingkungan Sekolah · Desa Muntai
              </span>
              <h3 className="font-heading text-xl sm:text-2xl font-extrabold leading-snug">
                Gedung & Halaman Sekolah Asri
              </h3>
              <p className="text-sm text-slate-100 mt-1.5 max-w-lg leading-relaxed">
                Lingkungan belajar yang tenang, bersih, dan tertata di Kecamatan Bantan mendukung fokus belajar serta kenyamanan siswa setiap pagi.
              </p>
            </div>
          </button>

          {/* Right Structured Institutional Pillars */}
          <StaggerGrid className="lg:col-span-6 grid grid-cols-1 gap-3.5 sm:gap-4" staggerMs={80}>
            <div className={`h-full rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-ocean/[0.08] ${cardSurface}`}>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-bantan tabular-nums">
                  01 · {stats.rombelCount} Rombel Aktif
                </span>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  ±{Math.max(15, Math.round(stats.studentsCount / Math.max(1, stats.rombelCount)))} Siswa / Kelas
                </span>
              </div>
              <div>
                <h3 className="font-heading text-base sm:text-lg font-bold text-ocean">
                  Rasio Kelas Ideal & Pendampingan Personal
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Jumlah siswa per rombel terjaga ideal sehingga wali kelas dan guru mata pelajaran dapat memantau perkembangan akademik serta karakter tiap anak secara dekat.
                </p>
              </div>
            </div>

            <div className={`h-full rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-ocean/[0.08] ${cardSurface}`}>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-bantan">
                  02 · Literasi Digital
                </span>
                <span className="text-xs font-medium text-slate-500">Gratis & Resmi</span>
              </div>
              <div>
                <h3 className="font-heading text-base sm:text-lg font-bold text-ocean">
                  Buku Paket Digital SMP (SIBI Kemendikdasmen)
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Akses dan unduh gratis buku teks resmi Kurikulum Merdeka jenjang SMP/MTs (Kelas VII–IX) serta buku bacaan literasi langsung dari portal SIBI Kemendikdasmen.
                </p>
              </div>
              <a
                href={sibiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-sm text-xs font-bold text-bantan hover:text-ocean transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan w-fit"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Buka Katalog Buku SMP (SIBI)</span>
                <ExternalLink className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>

            <div className={`h-full rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-ocean/[0.08] ${cardSurface}`}>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-bantan">
                  03 · Pengembangan Diri
                </span>
                <span className="text-xs font-medium text-slate-500">Ekstrakurikuler Aktif</span>
              </div>
              <div>
                <h3 className="font-heading text-base sm:text-lg font-bold text-ocean">
                  OSIS, Pramuka & Seni Budaya Melayu
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Wadah melatih kepemimpinan, kemandirian, jurnalisme mading siswa terkurasi guru, olahraga, serta pelestarian seni budaya Melayu Kabupaten Bengkalis.
                </p>
              </div>
            </div>
          </StaggerGrid>
        </div>
      </div>
    </RevealSection>
  );
};
