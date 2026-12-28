import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { PublicFinanceSummary } from '../../types/finance';
import { formatRupiah } from '../../lib/schoolLogic';
import type { AppView } from '../SchoolNavbar';
import { AnimatedNumber, RevealSection } from './landingPrimitives';

interface FinanceSummarySectionProps {
  financePublic: PublicFinanceSummary;
  onNavigate: (view: AppView, hash?: string) => void;
  surfaceTone?: 'alt' | 'base';
}

export const FinanceSummarySection: React.FC<FinanceSummarySectionProps> = ({
  financePublic,
  onNavigate,
  surfaceTone = 'alt',
}) => {
  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'bg-[#F3F6FA]';
  const cardSurface =
    surfaceTone === 'base'
      ? 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.05]'
      : 'bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04]';

  return (
    <RevealSection id="keuangan" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`rounded-2xl p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${cardSurface}`}>
          <div className="max-w-xl space-y-2">
            <p className="text-sm font-bold text-bantan">
              Transparansi Anggaran {financePublic.fiscalYear}
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
              Laporan Keuangan Sekolah Terbuka & Akuntabel
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Masyarakat dan komite sekolah dapat memantau realisasi Dana BOS dan kas sekolah per triwulan secara transparan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 shrink-0">
            <div className="bg-[#E9EFF6]/70 rounded-xl p-4">
              <div className="text-xs text-slate-600 font-medium">Total Pemasukan</div>
              <div className="font-mono font-bold text-base sm:text-lg text-leaf mt-1 tabular-nums">
                <AnimatedNumber
                  value={financePublic.totalIncome}
                  durationMs={850}
                  formatter={formatRupiah}
                />
              </div>
            </div>
            <div className="bg-[#E9EFF6]/70 rounded-xl p-4">
              <div className="text-xs text-slate-600 font-medium">Total Realisasi</div>
              <div className="font-mono font-bold text-base sm:text-lg text-ocean mt-1 tabular-nums">
                <AnimatedNumber
                  value={financePublic.totalExpense}
                  durationMs={850}
                  formatter={formatRupiah}
                />
              </div>
            </div>
            <div className="bg-[#E9EFF6]/70 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-600 font-medium">Saldo Berjalan</div>
                <div className="font-mono font-bold text-base sm:text-lg text-bantan mt-1 tabular-nums">
                  <AnimatedNumber
                    value={financePublic.currentBalance}
                    durationMs={850}
                    formatter={formatRupiah}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('keuangan')}
                className="group mt-2 inline-flex items-center gap-1 rounded-sm text-xs font-bold text-ocean hover:text-bantan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan cursor-pointer"
              >
                <span>Lihat Grafik Lengkap</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
};
