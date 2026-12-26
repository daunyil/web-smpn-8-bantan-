import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ShieldCheck } from 'lucide-react';
import type { PublicFinanceSummary } from '../types';
import { formatRupiah } from '../lib/schoolLogic';

interface FinancePublicPageProps {
  finance: PublicFinanceSummary;
  schoolName: string;
}

export const FinancePublicPage: React.FC<FinancePublicPageProps> = ({ finance, schoolName }) => {
  const absorptionRate =
    finance.totalIncome > 0 ? Math.round((finance.totalExpense / finance.totalIncome) * 100) : 0;

  return (
    <main className="pt-24 pb-20 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <section className="rounded-2xl bg-ocean text-white p-7 sm:p-10 space-y-3">
          <p className="text-xs sm:text-sm font-bold text-gold">
            Keterbukaan Informasi Publik · Tahun Anggaran {finance.fiscalYear}
          </p>
          <h1 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">
            Transparansi Laporan Keuangan {schoolName}
          </h1>
          <p className="text-sm sm:text-base text-blue-100 max-w-3xl leading-relaxed">
            Ringkasan realisasi penerimaan dan penggunaan Dana BOS Reguler serta kas operasional sekolah per triwulan untuk mendukung pengawasan komite sekolah dan masyarakat Desa Muntai.
          </p>
        </section>

        {/* KPI Cards */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500">Total Pemasukan ({finance.fiscalYear})</div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-leaf mt-1.5 tabular-nums">
              {formatRupiah(finance.totalIncome)}
            </div>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500">Total Realisasi Belanja</div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-ocean mt-1.5 tabular-nums">
              {formatRupiah(finance.totalExpense)}
            </div>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500">Saldo Kas Berjalan</div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-bantan mt-1.5 tabular-nums">
              {formatRupiah(finance.currentBalance)}
            </div>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="text-xs font-medium text-slate-500">Tingkat Serapan Anggaran</div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-ocean mt-1.5 tabular-nums">
              {absorptionRate}%
            </div>
          </div>
        </section>

        {/* Charts & Category Breakdown */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div>
              <h2 className="font-heading font-bold text-lg text-ocean">
                Grafik Pemasukan vs Pengeluaran per Triwulan
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan alokasi dan realisasi anggaran sekolah sepanjang tahun {finance.fiscalYear}
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={finance.byQuarter} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="quarter" tick={{ fontSize: 12, fill: '#334155' }} />
                  <YAxis
                    tickFormatter={(v) => `${Math.round(Number(v) / 1_000_000)}jt`}
                    tick={{ fontSize: 12, fill: '#334155' }}
                  />
                  <Tooltip
                    formatter={(value) => formatRupiah(Number(value))}
                    contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="pemasukan" name="Pemasukan" fill="#15803D" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#165BD8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div>
              <h2 className="font-heading font-bold text-lg text-ocean">
                Distribusi per Pos Anggaran
              </h2>
              <p className="text-xs text-slate-500">
                Rekapitulasi belanja sekolah berdasarkan komponen kegiatan
              </p>
            </div>
            <div className="space-y-4">
              {finance.byCategory
                .filter((c) => c.pengeluaran > 0)
                .sort((a, b) => b.pengeluaran - a.pengeluaran)
                .map((cat) => {
                  const pct =
                    finance.totalExpense > 0
                      ? Math.round((cat.pengeluaran / finance.totalExpense) * 100)
                      : 0;
                  return (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <span className="font-semibold text-ocean truncate">{cat.category}</span>
                        <span className="font-mono font-semibold text-slate-700 shrink-0 tabular-nums">
                          {formatRupiah(cat.pengeluaran)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-bantan rounded-full"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </section>

        {/* Public Sanitized Ledger Table */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-heading font-bold text-lg text-ocean">
                Rekapitulasi Realisasi Anggaran Publik
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Menampilkan uraian pos anggaran tanpa mengekspos nomor rekening atau bukti kuitansi internal.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
              <ShieldCheck className="w-4 h-4" />
              <span>Terverifikasi Bendahara & Kepala Sekolah</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Tanggal</th>
                  <th className="py-3.5 px-5">Triwulan</th>
                  <th className="py-3.5 px-5">Pos Anggaran</th>
                  <th className="py-3.5 px-5">Uraian Kegiatan</th>
                  <th className="py-3.5 px-5">Jenis</th>
                  <th className="py-3.5 px-5 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {finance.recentPublicEntries.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {row.date}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold text-ocean whitespace-nowrap">
                      {row.quarter}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-ocean">{row.category}</td>
                    <td className="py-3.5 px-5 text-slate-600">{row.description}</td>
                    <td className="py-3.5 px-5 text-xs font-semibold whitespace-nowrap">
                      <span className={row.type === 'PEMASUKAN' ? 'text-leaf' : 'text-bantan'}>
                        {row.type === 'PEMASUKAN' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td
                      className={`py-3.5 px-5 font-mono font-semibold text-right whitespace-nowrap tabular-nums ${
                        row.type === 'PEMASUKAN' ? 'text-leaf' : 'text-ocean'
                      }`}
                    >
                      {row.type === 'PEMASUKAN' ? '+' : '-'} {formatRupiah(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
};
