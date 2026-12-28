import React, { useMemo, useState } from 'react';
import { ChevronDown, Maximize2, Search } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type { GalleryItem } from '../../types/public';
import type { Teacher, TeacherCategory } from '../../types/staff';
import { formatNoBreakClass, getInitials, RevealSection, SafeImage } from './landingPrimitives';

interface TeachersDirectorySectionProps {
  settings: SiteSettings;
  teachers: Teacher[];
  onOpenLightbox: (item: GalleryItem) => void;
  surfaceTone?: 'alt' | 'base';
}

export const TeachersDirectorySection: React.FC<TeachersDirectorySectionProps> = ({
  settings,
  teachers,
  onOpenLightbox,
  surfaceTone = 'base',
}) => {
  const [teacherFilter, setTeacherFilter] = useState<'semua' | TeacherCategory>('semua');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [showAllTeachers, setShowAllTeachers] = useState(false);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const catMatch = teacherFilter === 'semua' || t.category === teacherFilter;
      const q = teacherSearch.trim().toLowerCase();
      const searchMatch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.role.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [teachers, teacherFilter, teacherSearch]);

  const waliCount = useMemo(
    () => teachers.filter((t) => t.category === 'wali').length,
    [teachers]
  );

  const visibleTeachers = useMemo(() => {
    if (teacherFilter !== 'semua' || teacherSearch.trim() || showAllTeachers) {
      return filteredTeachers;
    }
    return filteredTeachers.slice(0, 6);
  }, [filteredTeachers, teacherFilter, teacherSearch, showAllTeachers]);

  const groupPhoto =
    settings.teachersGroupPhoto ||
    '/src/assets/images/majelis_guru_bantan_1796806627143.jpg';
  const groupCaption =
    settings.teachersGroupCaption ||
    'Majelis Guru & Tenaga Kependidikan SMPN 8 Bantan';

  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'bg-[#F3F6FA]';
  const cardSurface =
    surfaceTone === 'base'
      ? 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.05]'
      : 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04]';

  return (
    <RevealSection id="guru" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl space-y-1.5 mb-6 sm:mb-8">
          <p className="text-sm font-bold text-bantan">Pendidik & Tenaga Kependidikan</p>
          <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
            Majelis Guru & Staf ({teachers.length} Orang)
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Tenaga pendidik berdedikasi yang mendampingi capaian akademik, pembinaan karakter, serta layanan pendidikan SMPN 8 Bantan.
          </p>
        </div>

        {/* Wide Editorial Panoramic Banner: Foto Bersama Majelis Guru */}
        <button
          type="button"
          onClick={() =>
            onOpenLightbox({
              id: 'majelis-guru-banner',
              title: groupCaption,
              description: `${teachers.length} pendidik & staf profesional · ${waliCount} wali kelas aktif mendampingi siswa kelas VII, VIII, dan IX di SMPN 8 Bantan, Desa Muntai.`,
              category: 'Majelis Guru',
              photo: groupPhoto,
              createdAt: '',
            })
          }
          className={`group relative block w-full overflow-hidden rounded-2xl bg-ocean text-left shadow-sm shadow-ocean/[0.08] mb-6 sm:mb-8 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan focus-visible:ring-offset-2 ${
            surfaceTone === 'base' ? 'ring-1 ring-ocean/[0.05]' : ''
          }`}
        >
          <div className="aspect-[4/3] sm:aspect-[21/9] lg:max-h-[380px] w-full overflow-hidden">
            <SafeImage
              src={groupPhoto}
              alt={groupCaption}
              fallbackLabel="Majelis Guru"
              className="w-full h-full object-cover object-[center_22%] sm:object-[center_26%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-ocean/95 via-ocean/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 text-white">
            <div className="space-y-0.5 sm:space-y-1 max-w-2xl">
              <p className="text-xs font-bold text-gold">
                Keluarga Besar Pendidik · Desa Muntai
              </p>
              <h3 className="font-heading text-base sm:text-2xl font-extrabold leading-snug">
                {groupCaption}
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 tabular-nums">
                {teachers.length} Pendidik & Staf · {waliCount} Wali Kelas Aktif
                <span className="hidden sm:inline"> · Pendampingan Akademik & Karakter</span>
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white group-hover:text-gold transition-colors shrink-0">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Perbesar Foto</span>
            </span>
          </div>
        </button>

        {/* Search & Category Filter Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
            Menampilkan{' '}
            <strong className="font-semibold text-ocean">{visibleTeachers.length}</strong> dari{' '}
            <strong className="font-semibold text-ocean">{filteredTeachers.length}</strong>{' '}
            pendidik & tenaga kependidikan
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Cari nama guru atau mata pelajaran"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Cari nama atau mapel..."
                className="w-full sm:w-56 pl-10 pr-4 py-2 rounded-lg bg-[#FAFBFD] border border-slate-300 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan focus-visible:border-bantan transition-colors"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filter kategori guru"
              className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 bg-ocean/[0.06] rounded-lg"
            >
              {(
                [
                  ['semua', 'Semua'],
                  ['mapel', 'Guru Mapel'],
                  ['wali', 'Wali Kelas'],
                  ['staf', 'Staf'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={teacherFilter === val}
                  onClick={() => {
                    setTeacherFilter(val);
                    setShowAllTeachers(false);
                  }}
                  className={`px-2 sm:px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap text-center transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan cursor-pointer ${
                    teacherFilter === val
                      ? 'bg-[#FAFBFD] text-ocean shadow-xs'
                      : 'text-slate-600 hover:text-ocean'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2-Column Editorial Directory List */}
        {visibleTeachers.length === 0 ? (
          <div className={`rounded-2xl p-8 text-center text-sm text-slate-600 ${cardSurface}`}>
            Tidak ada guru atau staf yang cocok dengan kata kunci "{teacherSearch}".
          </div>
        ) : (
          <div className={`rounded-2xl overflow-hidden ${cardSurface}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 [&>*:last-child]:border-b-0 md:[&>*:nth-last-child(2):nth-child(odd)]:border-b-0">
              {visibleTeachers.map((teacher, idx) => {
                const roleDuplicatesBadge =
                  teacher.role.trim().toLowerCase() === teacher.badge.trim().toLowerCase();
                return (
                  <article
                    key={teacher.id}
                    style={{ animationDelay: `${Math.min(idx, 7) * 35}ms` }}
                    className="p-4 sm:p-5 border-b border-ocean/[0.06] md:odd:border-r md:odd:border-ocean/[0.06] flex items-start gap-3.5 sm:gap-4 hover:bg-[#E9EFF6]/45 transition-colors duration-150 animate-fade-up"
                  >
                    {teacher.photo ? (
                      <SafeImage
                        src={teacher.photo}
                        alt={teacher.name}
                        fallbackLabel={getInitials(teacher.name)}
                        className="w-12 h-12 rounded-xl object-cover object-top shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#E9EFF6] text-ocean flex items-center justify-center font-heading font-bold text-sm tracking-tight shrink-0">
                        {getInitials(teacher.name)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-heading font-bold text-[15px] sm:text-base text-ocean leading-snug">
                          {teacher.name}
                        </h3>
                        <span className="text-xs font-semibold text-bantan bg-bantan/[0.08] px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                          {teacher.badge}
                        </span>
                      </div>
                      {!roleDuplicatesBadge && (
                        <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                          {formatNoBreakClass(teacher.role)}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 leading-snug">
                        {teacher.subject} · {teacher.education}
                      </p>
                      {teacher.showNipPublic && teacher.nip && (
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          NIP {teacher.nip}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {teacherFilter === 'semua' && !teacherSearch.trim() && filteredTeachers.length > 6 && (
          <div className="mt-7 text-center">
            <button
              type="button"
              onClick={() => setShowAllTeachers((prev) => !prev)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FAFBFD] border border-slate-300 hover:border-ocean text-ocean text-sm font-semibold transition-[border-color,background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan focus-visible:ring-offset-2 cursor-pointer"
            >
              <span>
                {showAllTeachers
                  ? 'Tampilkan Lebih Ringkas'
                  : `Lihat Seluruh ${filteredTeachers.length} Profil Guru & Staf`}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${showAllTeachers ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        )}
      </div>
    </RevealSection>
  );
};
