import React from 'react';
import type { SiteSettings } from '../../types/cms';
import { RevealSection, StaggerGrid } from './landingPrimitives';

interface VisionMissionSectionProps {
  settings: SiteSettings;
  surfaceTone?: 'alt' | 'base';
}

export const VisionMissionSection: React.FC<VisionMissionSectionProps> = ({
  settings,
  surfaceTone = 'base',
}) => {
  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'pattern-bantan';
  const cardSurface =
    surfaceTone === 'base'
      ? 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.05]'
      : 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04]';

  return (
    <RevealSection id="visi-misi" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm font-bold text-bantan">Arah & Jati Diri Sekolah</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
              Visi & Nilai Inti {settings.schoolName}
            </h2>
            <div className="rounded-2xl bg-ocean text-white p-5 sm:p-6 shadow-lg shadow-ocean/10">
              <div className="text-xs font-bold text-gold mb-2">Visi Sekolah</div>
              <p className="font-editorial italic text-lg sm:text-xl leading-relaxed text-white">
                “{settings.vision}”
              </p>
            </div>
          </div>

          <StaggerGrid className="lg:col-span-7 grid sm:grid-cols-2 gap-3.5 sm:gap-4" staggerMs={75}>
            {settings.missions.map((mission, idx) => (
              <div
                key={mission.title}
                className={`h-full rounded-2xl p-4 sm:p-5 space-y-2 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-ocean/[0.08] ${cardSurface}`}
              >
                <div className="font-mono text-xs font-semibold text-bantan tabular-nums">
                  0{idx + 1}.
                </div>
                <h3 className="font-heading font-bold text-base sm:text-lg text-ocean">{mission.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{mission.description}</p>
              </div>
            ))}
          </StaggerGrid>
        </div>
      </div>
    </RevealSection>
  );
};
