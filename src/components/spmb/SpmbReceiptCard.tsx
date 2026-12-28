import React from 'react';
import { CheckCircle2, Printer, XCircle } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type { SpmbRegistration } from '../../types/spmb';
import { evaluateSpmbCompleteness } from '../../lib/schoolLogic';
import { formatFullAddress, getSpmbStatusMeta } from './spmbFormHelpers';

interface SpmbReceiptCardProps {
  reg: SpmbRegistration;
  settings: SiteSettings;
  isPublicLookup?: boolean;
}

export const SpmbReceiptCard: React.FC<SpmbReceiptCardProps> = ({
  reg,
  settings,
  isPublicLookup = false,
}) => {
  const st = getSpmbStatusMeta(reg.status);
  const comp = evaluateSpmbCompleteness(reg.documents);
  const birthLine = reg.birthPlace ? `${reg.birthPlace}, ${reg.birthDate}` : reg.birthDate;
  const periodicParts = [
    reg.heightCm ? `Tinggi ${reg.heightCm} cm` : null,
    reg.weightKg ? `Berat ${reg.weightKg} kg` : null,
    reg.distanceToSchoolKm !== undefined ? `Jarak ${reg.distanceToSchoolKm} km` : null,
    reg.travelTimeMinutes ? `Waktu ${reg.travelTimeMinutes} mnt` : null,
  ].filter(Boolean);

  return (
    <div className="rounded-2xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] print:bg-white print:shadow-none print:ring-0 print:border print:border-slate-500 print:rounded-none p-6 sm:p-8 lg:p-5 xl:p-6 space-y-6 lg:space-y-4">
      {/* Official Kop Surat Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-ocean pb-5 lg:pb-3.5">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/aistudio/image_1eeadee5.png"
            alt="Logo SMPN 8 Bantan"
            referrerPolicy="no-referrer"
            className="w-13 h-13 object-contain shrink-0"
          />
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Pemerintah Kabupaten Bengkalis · Dinas Pendidikan
            </div>
            <div className="font-heading font-extrabold text-lg sm:text-xl text-ocean leading-tight">
              {settings.schoolName}
            </div>
            <div className="text-xs text-slate-600">
              NPSN {settings.npsn} · {settings.address}
            </div>
          </div>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Kartu Bukti SPMB (Standar Dapodik) {settings.spmbAcademicYear}
          </div>
          <div className="font-mono font-bold text-lg text-bantan tabular-nums">
            {reg.registrationNumber}
          </div>
        </div>
      </div>

      <div className={`rounded-xl border px-4 py-3 ${st.bg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={`text-sm font-bold ${st.color}`}>Status: {st.label}</div>
          <div className="text-xs font-semibold text-ocean font-mono tabular-nums">
            Kelengkapan Berkas Wajib: {comp.requiredAttached}/{comp.requiredTotal} ({comp.percentage}%)
          </div>
        </div>
        <p className="text-xs sm:text-sm text-slate-700 mt-1">{reg.reviewNote}</p>
      </div>

      {/* Ringkasan Identitas & Data Dapodik */}
      <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Nama Calon Peserta Didik</dt>
          <dd className="font-semibold text-ocean mt-0.5">{reg.studentName}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">NISN / Jenis Kelamin</dt>
          <dd className="font-mono font-semibold text-ocean mt-0.5 tabular-nums">
            {reg.nisn} ({reg.gender === 'L' ? 'Laki-laki' : 'Perempuan'})
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Jalur Pendaftaran</dt>
          <dd className="font-semibold text-bantan mt-0.5">{reg.pathway}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">NIK Siswa (16 Digit)</dt>
          <dd className="font-mono font-medium text-ocean mt-0.5 tabular-nums">{reg.nik || '—'}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Nomor Kartu Keluarga (KK)</dt>
          <dd className="font-mono font-medium text-ocean mt-0.5 tabular-nums">
            {reg.kkNumber || '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Tempat, Tanggal Lahir</dt>
          <dd className="font-medium text-ocean mt-0.5">{birthLine}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Agama · Anak ke / Saudara</dt>
          <dd className="font-medium text-ocean mt-0.5">
            {reg.religion || '—'}
            {reg.birthOrder ? ` · Anak ke-${reg.birthOrder}` : ''}
            {reg.siblingsCount !== undefined ? ` (${reg.siblingsCount} saudara)` : ''}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Asal Sekolah (SD/MI) &amp; NPSN</dt>
          <dd className="font-semibold text-ocean mt-0.5">
            {reg.originSchool}
            {reg.originSchoolNpsn ? (
              <span className="font-mono text-xs text-slate-500"> · NPSN {reg.originSchoolNpsn}</span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Tempat Tinggal &amp; Transportasi</dt>
          <dd className="font-medium text-ocean mt-0.5">
            {reg.residenceType || '—'}
            {reg.transportMode ? ` · ${reg.transportMode}` : ''}
          </dd>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <dt className="text-xs text-slate-500">Alamat Domisili Sesuai KK</dt>
          <dd className="font-medium text-slate-700 mt-0.5">{formatFullAddress(reg)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Data Ayah Kandung</dt>
          <dd className="font-medium text-ocean mt-0.5">
            {reg.fatherName || reg.parentName}
            {reg.fatherOccupation ? (
              <span className="block text-xs text-slate-500">
                {reg.fatherEducation ? `${reg.fatherEducation} · ` : ''}
                {reg.fatherOccupation}
              </span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Data Ibu Kandung (VervalPD)</dt>
          <dd className="font-medium text-ocean mt-0.5">
            {reg.motherName || '—'}
            {reg.motherOccupation ? (
              <span className="block text-xs text-slate-500">
                {reg.motherEducation ? `${reg.motherEducation} · ` : ''}
                {reg.motherOccupation}
              </span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">No. HP / WhatsApp Aktif</dt>
          <dd className="font-mono font-semibold text-ocean mt-0.5 tabular-nums">
            {reg.parentPhone}
            {reg.guardianName ? (
              <span className="block font-sans text-xs font-normal text-slate-500">
                Wali: {reg.guardianName}
              </span>
            ) : null}
          </dd>
        </div>
        {(periodicParts.length > 0 || reg.kpsPkhKipNumber) && (
          <div className="sm:col-span-2 lg:col-span-3 pt-2 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
            {periodicParts.length > 0 && (
              <span>
                <strong className="text-ocean">Data Periodik:</strong> {periodicParts.join(' · ')}
              </span>
            )}
            {reg.kpsPkhKipNumber && (
              <span>
                <strong className="text-ocean">No. KIP/PKH/KKS:</strong>{' '}
                <span className="font-mono">{reg.kpsPkhKipNumber}</span>
              </span>
            )}
          </div>
        )}
      </dl>

      {isPublicLookup && (
        <p className="text-[11px] text-slate-500 no-print">
          Demi privasi kependudukan, sebagian digit NIK dan Nomor KK disamarkan pada pencarian publik. Data lengkap tersimpan aman untuk verifikasi Panitia SPMB &amp; Operator Dapodik.
        </p>
      )}

      {/* Checklist Kelengkapan Berkas */}
      <div className="space-y-2.5">
        <div className="text-xs font-bold text-ocean">Checklist Kelengkapan Berkas Persyaratan</div>
        <div className="overflow-x-auto ring-1 ring-ocean/[0.06] rounded-xl bg-[#FAFBFD]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2 px-3.5">Jenis Berkas</th>
                <th className="py-2 px-3.5">Sifat</th>
                <th className="py-2 px-3.5">Status</th>
                <th className="py-2 px-3.5">Nama File &amp; Ukuran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
              {comp.items.map((slot) => (
                <tr key={slot.kind}>
                  <td className="py-2 px-3.5 font-semibold text-ocean">{slot.label}</td>
                  <td className="py-2 px-3.5 text-slate-600">
                    {slot.required ? 'Wajib' : 'Opsional'}
                  </td>
                  <td className="py-2 px-3.5">
                    {slot.attached ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-leaf">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Terlampir</span>
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          slot.required ? 'text-crimson' : 'text-slate-400'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Belum Terlampir</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3.5 font-mono text-slate-600 tabular-nums">
                    {slot.doc
                      ? `${slot.doc.fileName} (${Math.max(1, Math.round(slot.doc.sizeBytes / 1024))} KB)`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print-only Official Signature Block */}
      <div className="hidden print:grid grid-cols-2 gap-8 pt-8 text-xs text-slate-800">
        <div className="text-center space-y-14">
          <div>Orang Tua / Wali Calon Siswa</div>
          <div className="font-semibold underline">{reg.parentName}</div>
        </div>
        <div className="text-center space-y-14">
          <div>
            Desa Muntai,{' '}
            {new Date().toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            <br />
            Panitia Verifikasi SPMB {settings.schoolName}
          </div>
          <div className="font-semibold">____________________________</div>
        </div>
      </div>

      <div className="pt-4 lg:pt-3 border-t border-ocean/[0.06] flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="text-xs text-slate-500">
          {comp.isComplete
            ? 'Seluruh berkas wajib telah terlampir. Bawa berkas asli saat daftar ulang di sekolah.'
            : `Masih terdapat berkas wajib yang belum terlampir: ${comp.missingRequiredLabels.join(', ')}.`}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ocean hover:bg-bantan text-white text-xs sm:text-sm font-semibold cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak / Simpan PDF</span>
        </button>
      </div>
    </div>
  );
};
