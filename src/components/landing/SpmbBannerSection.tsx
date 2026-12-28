import React from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type { AppView } from '../SchoolNavbar';
import { RevealSection } from './landingPrimitives';

interface SpmbBannerSectionProps {
  settings: SiteSettings;
  waHref: string;
  onNavigate: (view: AppView, hash?: string) => void;
  surfaceTone?: 'alt' | 'base';
}

export const SpmbBannerSection: React.FC<SpmbBannerSectionProps> = ({
  settings,
  waHref,
  onNavigate,
  surfaceTone = 'base',
}) => {
  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'bg-[#F3F6FA]';

  return (
    <RevealSection id="spmb-cta" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-ocean p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-white shadow-xl shadow-ocean/15">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs sm:text-sm font-bold text-gold">
              SPMB Tahun Ajaran {settings.spmbAcademicYear}
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
              Mari Bergabung Bersama Keluarga Besar {settings.schoolName}
            </h2>
            <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed">
              {settings.spmbScheduleText}. Daftar melalui formulir pra-pendaftaran mandiri sekolah atau tautan portal Disdik Kabupaten Bengkalis.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('spmb')}
              className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-sm whitespace-nowrap transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ocean cursor-pointer"
            >
              <span>Buka Portal SPMB</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-heading font-semibold text-sm border border-white/25 whitespace-nowrap transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ocean"
            >
              <MessageCircle className="w-4 h-4 text-gold" />
              <span>Tanya via WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </RevealSection>
  );
};
