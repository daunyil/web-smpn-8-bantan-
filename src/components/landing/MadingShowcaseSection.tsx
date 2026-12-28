import React from 'react';
import { Calendar, ChevronRight, ShieldCheck } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type { MadingArticle, SchoolEvent } from '../../types/public';
import { formatEventDateParts } from '../../lib/schoolLogic';
import { RevealSection, SafeImage, StaggerGrid } from './landingPrimitives';

interface MadingShowcaseSectionProps {
  settings: SiteSettings;
  events: SchoolEvent[];
  mading: MadingArticle[];
  onOpenNotifPanel: () => void;
  onOpenArticle: (article: MadingArticle) => void;
  surfaceTone?: 'alt' | 'base';
}

export const MadingShowcaseSection: React.FC<MadingShowcaseSectionProps> = ({
  settings,
  events,
  mading,
  onOpenNotifPanel,
  onOpenArticle,
  surfaceTone = 'base',
}) => {
  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'bg-[#F3F6FA]';
  const cardSurface =
    surfaceTone === 'base'
      ? 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.05]'
      : 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04]';

  return (
    <RevealSection id="mading" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-bantan">Kabar Sekolah & Karya Siswa</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
              Mading Digital OSIS & Berita Terbaru
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-leaf">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Dikelola OSIS · Melalui Gate Kurasi Admin Guru</span>
          </div>
        </div>

        {/* Agenda & Event Sekolah Terdekat */}
        {events.length > 0 && (
          <div className={`rounded-2xl overflow-hidden mb-6 sm:mb-8 ${cardSurface}`}>
            <div className="px-4 sm:px-5 py-3 border-b border-ocean/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className="w-4 h-4 text-bantan shrink-0" />
                <p className="font-heading font-bold text-sm sm:text-base text-ocean">
                  Agenda & Event Sekolah · TA {settings.spmbAcademicYear}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenNotifPanel}
                className="group inline-flex items-center gap-1 rounded-sm text-xs font-bold text-bantan hover:text-ocean whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan cursor-pointer"
              >
                <span>Lihat Semua Agenda ({events.length})</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-ocean/[0.06]">
              {events.slice(0, 3).map((ev) => {
                const parts = formatEventDateParts(ev.startDate, ev.endDate);
                return (
                  <div
                    key={ev.id}
                    className="p-4 sm:p-5 flex items-start gap-3.5 hover:bg-[#E9EFF6]/40 transition-colors"
                  >
                    <div className="w-14 rounded-xl bg-[#E9EFF6] py-2 text-center shrink-0">
                      <div className="font-mono text-lg font-extrabold text-ocean leading-none tabular-nums">
                        {parts.day}
                      </div>
                      <div className="text-xs font-bold text-bantan mt-1">{parts.month}</div>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-bantan">{ev.category}</span>
                        {' · '}
                        <span className="tabular-nums">{parts.rangeLabel}</span>
                      </div>
                      <h3 className="font-heading font-bold text-sm sm:text-[15px] text-ocean leading-snug">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-1">{ev.location}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <StaggerGrid className="grid md:grid-cols-3 gap-4 sm:gap-5" staggerMs={85}>
          {mading.map((article) => (
            <article
              key={article.id}
              className={`group h-full rounded-xl overflow-hidden flex flex-col hover:-translate-y-1 hover:shadow-lg hover:shadow-ocean/[0.09] transition-[transform,box-shadow] duration-250 ${cardSurface}`}
            >
              <div className="aspect-[16/10] bg-[#E9EFF6] overflow-hidden">
                <SafeImage
                  src={article.photo}
                  alt={article.title}
                  fallbackLabel="Mading OSIS"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col">
                <div className="text-xs font-medium text-slate-500 mb-2">
                  <span className="font-semibold text-bantan">{article.category}</span>
                  {' · '}
                  <span>{article.authorStudentName}</span>
                  {' · '}
                  <span>
                    {new Date(article.approvedAt || article.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <h3 className="font-heading font-bold text-lg text-ocean leading-snug group-hover:text-bantan transition-colors">
                  {article.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2.5 line-clamp-3 flex-1">{article.excerpt}</p>
                <div className="mt-4 pt-3.5 border-t border-ocean/[0.06] flex items-center justify-between gap-2">
                  <span className="text-xs text-leaf font-medium">
                    Terverifikasi {article.approvedByName || 'Admin Guru'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article)}
                    className="inline-flex items-center gap-1 rounded-sm text-xs font-bold text-bantan hover:text-ocean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan cursor-pointer"
                  >
                    <span>Baca Artikel</span>
                    <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </StaggerGrid>
      </div>
    </RevealSection>
  );
};
