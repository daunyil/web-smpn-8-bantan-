import React, { useMemo, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import {
  MELAYU_PANTUN_BANK,
  formatPantunCopyText,
  getDailyPantun,
  getDailyPantunIndex,
} from '../../lib/melayuPantun';

interface MelayuPantunCardProps {
  featuredPantun?: string;
}

export const MelayuPantunCard: React.FC<MelayuPantunCardProps> = ({ featuredPantun }) => {
  const dailyPantun = useMemo(
    () => getDailyPantun(new Date(), featuredPantun),
    [featuredPantun]
  );
  const dailyIndex = useMemo(() => getDailyPantunIndex(new Date()), []);
  const [cycleOffset, setCycleOffset] = useState(0);
  const [copied, setCopied] = useState(false);

  const activePantun = useMemo(() => {
    if (cycleOffset === 0) return dailyPantun;
    const nextIdx = (dailyIndex + cycleOffset) % MELAYU_PANTUN_BANK.length;
    return MELAYU_PANTUN_BANK[nextIdx];
  }, [cycleOffset, dailyPantun, dailyIndex]);

  const handleNext = () => {
    setCycleOffset((prev) => prev + 1);
    setCopied(false);
  };

  const handleCopy = async () => {
    const text = formatPantunCopyText(activePantun);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      document.body.removeChild(helper);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      aria-label="Pojok Pantun Melayu Bantan"
      className="bg-[#F3F6FA] py-6 sm:py-8 no-print"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.06] py-4 px-5 lg:py-5 lg:px-6">
          {/* Ultra-thin Pucuk Rebung geometric Malay ornament */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 120"
            className="pointer-events-none select-none absolute -right-4 bottom-0 md:bottom-auto md:top-1/2 md:-translate-y-1/2 h-24 md:h-[140%] w-auto text-ocean opacity-[0.06]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          >
            <path d="M90 8 L138 112 L42 112 Z" />
            <path d="M90 26 L124 104 L56 104 Z" />
            <path d="M90 44 L110 96 L70 96 Z" />
            <path d="M90 62 L98 88 L82 88 Z" />
            <path d="M24 112 L52 54 L80 112" />
            <path d="M100 112 L128 54 L156 112" />
            <line x1="10" y1="112" x2="170" y2="112" />
            <line x1="90" y1="8" x2="90" y2="112" />
          </svg>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-3.5 md:gap-6">
            {/* Left Identity */}
            <div className="md:w-44 shrink-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-bantan">
                Pojok Pantun Melayu
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {activePantun.isCustom ? 'Pilihan Sekolah' : `Tema: ${activePantun.theme}`}
              </div>
            </div>

            {/* Center 4-line Pantun */}
            <blockquote className="flex-1 min-w-0 border-l-2 border-gold/70 pl-4 font-editorial italic text-sm sm:text-[15px] leading-relaxed text-ocean">
              <div className="grid sm:grid-cols-2 sm:gap-x-6 gap-y-0.5">
                <div className="space-y-0.5">
                  <p>{activePantun.lines[0]}</p>
                  <p>{activePantun.lines[1]}</p>
                </div>
                {(activePantun.lines[2] || activePantun.lines[3]) && (
                  <div className="space-y-0.5">
                    {activePantun.lines[2] && <p>{activePantun.lines[2]}</p>}
                    {activePantun.lines[3] && <p>{activePantun.lines[3]}</p>}
                  </div>
                )}
              </div>
            </blockquote>

            {/* Right Actions */}
            <div className="flex items-center gap-2 shrink-0 md:justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E9EFF6] hover:bg-ocean/10 text-ocean text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Pantun Lain</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ocean hover:bg-bantan text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-gold" />
                    <span>Tersalin ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
