import React from 'react';
import type { SiteSettings } from '../../types/cms';
import { AnimatedSignature, RevealSection, SafeImage } from './landingPrimitives';

interface PrincipalSectionProps {
  settings: SiteSettings;
  surfaceTone?: 'alt' | 'base';
}

export const PrincipalSection: React.FC<PrincipalSectionProps> = ({
  settings,
  surfaceTone = 'alt',
}) => {
  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'bg-[#F3F6FA]';
  const cardRing = surfaceTone === 'base' ? 'ring-1 ring-ocean/[0.05]' : '';

  return (
    <RevealSection id="sambutan" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-12 items-stretch">
          <div className="lg:col-span-5">
            <div className={`group relative rounded-2xl overflow-hidden aspect-[4/5] lg:aspect-[5/6] lg:h-full max-h-[520px] bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ${cardRing}`}>
              <SafeImage
                src={settings.principalPhoto}
                alt={`Potret ${settings.principalName}, ${settings.principalTitle}`}
                fallbackLabel={settings.principalName}
                className="w-full h-full object-cover object-[50%_22%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ocean/95 via-ocean/55 to-transparent p-5 pt-14 text-white">
                <div className="font-heading font-bold text-lg sm:text-xl">{settings.principalName}</div>
                <div className="text-xs sm:text-sm text-gold font-medium mt-0.5">
                  {settings.principalTitle}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-4 sm:space-y-5">
            <p className="text-sm font-bold text-bantan">Sambutan Kepala Sekolah</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
              Menyiapkan Generasi Pesisir Bantan yang Tangguh & Berakhlak Mulia
            </h2>

            <blockquote className="font-editorial italic text-lg sm:text-2xl text-ocean leading-relaxed py-3 border-y border-ocean/[0.08]">
              “{settings.principalQuote}”
            </blockquote>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {settings.principalMessage}
            </p>

            <div className="pt-3 flex items-center gap-4 border-t border-ocean/[0.08]">
              <AnimatedSignature />
              <div>
                <div className="font-heading font-bold text-sm text-ocean">
                  {settings.principalName}
                </div>
                <div className="text-xs text-slate-500">Desa Muntai, Kecamatan Bantan</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
};
