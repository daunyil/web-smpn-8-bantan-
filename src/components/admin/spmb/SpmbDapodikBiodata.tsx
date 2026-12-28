import React from 'react';
import type { SpmbRegistration } from '../../../types/spmb';
import { formatDapodikFullAddress, joinParentDetails } from './spmbHelpers';

interface SpmbDapodikBiodataProps {
  reg: SpmbRegistration;
}

const FieldItem: React.FC<{
  label: string;
  value: string;
  mono?: boolean;
  bold?: boolean;
}> = ({ label, value, mono, bold }) => (
  <div>
    <div className="text-[11px] text-slate-500">{label}</div>
    <div
      className={`${mono ? 'font-mono text-xs tabular-nums ' : ''}${
        bold ? 'font-bold ' : mono ? 'font-semibold ' : 'font-medium '
      }text-ocean`}
    >
      {value}
    </div>
  </div>
);

export const SpmbDapodikBiodata: React.FC<SpmbDapodikBiodataProps> = ({ reg }) => {
  const periodicText = [
    `${reg.heightCm ? `${reg.heightCm} cm` : '—'} / ${reg.weightKg ? `${reg.weightKg} kg` : '—'}`,
    reg.distanceToSchoolKm !== undefined ? `· ${reg.distanceToSchoolKm} km` : '',
    reg.travelTimeMinutes ? `(${reg.travelTimeMinutes} mnt)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="rounded-xl bg-[#F3F6FA] p-4 sm:p-5 space-y-4 text-xs sm:text-sm">
      <div className="flex items-center justify-between gap-2 border-b border-ocean/[0.06] pb-2.5">
        <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-ocean">
          Data Identitas Calon Peserta Didik (Standar Dapodik F-PD)
        </h4>
        <span className="font-mono text-[11px] font-semibold text-bantan">
          Jalur {reg.pathway}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <FieldItem label="Nama Lengkap" value={reg.studentName} bold />
        <FieldItem
          label="NISN / Jenis Kelamin"
          value={`${reg.nisn} (${reg.gender === 'L' ? 'Laki-laki' : 'Perempuan'})`}
          mono
        />
        <FieldItem
          label="Tempat, Tanggal Lahir"
          value={reg.birthPlace ? `${reg.birthPlace}, ${reg.birthDate}` : reg.birthDate}
        />
        <FieldItem label="NIK Siswa (16 Digit)" value={reg.nik || '—'} mono />
        <FieldItem label="Nomor Kartu Keluarga (KK)" value={reg.kkNumber || '—'} mono />
        <FieldItem
          label="Agama · Anak ke / Saudara"
          value={`${reg.religion || '—'}${reg.birthOrder ? ` · Anak ke-${reg.birthOrder}` : ''}${
            reg.siblingsCount !== undefined ? ` (${reg.siblingsCount} sdr)` : ''
          }`}
        />
        <div>
          <div className="text-[11px] text-slate-500">Asal Sekolah (SD/MI) &amp; NPSN</div>
          <div className="font-semibold text-ocean">
            {reg.originSchool}
            {reg.originSchoolNpsn && (
              <span className="block font-mono text-[11px] font-normal text-slate-500">
                NPSN {reg.originSchoolNpsn}
              </span>
            )}
          </div>
        </div>
        <FieldItem
          label="Tempat Tinggal & Transportasi"
          value={`${reg.residenceType || '—'}${reg.transportMode ? ` · ${reg.transportMode}` : ''}`}
        />
        <FieldItem label="Data Periodik (TB/BB · Jarak)" value={periodicText} mono />
        <div className="sm:col-span-2 lg:col-span-3">
          <div className="text-[11px] text-slate-500">Alamat Lengkap Sesuai KK</div>
          <div className="text-slate-700 font-medium">{formatDapodikFullAddress(reg)}</div>
        </div>
        {(reg.birthCertRegNo || reg.kpsPkhKipNumber) && (
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
            {reg.birthCertRegNo && (
              <span>
                No. Reg Akta: <strong className="font-mono text-ocean">{reg.birthCertRegNo}</strong>
              </span>
            )}
            {reg.kpsPkhKipNumber && (
              <span>
                No. KIP/PKH/KKS: <strong className="font-mono text-ocean">{reg.kpsPkhKipNumber}</strong>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3.5 pt-3 border-t border-ocean/[0.06]">
        <div className="space-y-0.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Ayah Kandung
          </div>
          <div className="font-semibold text-ocean">
            {reg.fatherName || reg.parentName}
            {reg.fatherBirthYear ? ` (Lahir ${reg.fatherBirthYear})` : ''}
          </div>
          {reg.fatherNik && (
            <div className="font-mono text-[11px] text-slate-600 tabular-nums">
              NIK: {reg.fatherNik}
            </div>
          )}
          <div className="text-xs text-slate-600">
            {joinParentDetails(reg.fatherEducation, reg.fatherOccupation, reg.fatherIncome)}
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-bantan">
            Ibu Kandung (Kunci VervalPD)
          </div>
          <div className="font-semibold text-ocean">
            {reg.motherName || '—'}
            {reg.motherBirthYear ? ` (Lahir ${reg.motherBirthYear})` : ''}
          </div>
          {reg.motherNik && (
            <div className="font-mono text-[11px] text-slate-600 tabular-nums">
              NIK: {reg.motherNik}
            </div>
          )}
          <div className="text-xs text-slate-600">
            {joinParentDetails(reg.motherEducation, reg.motherOccupation, reg.motherIncome)}
          </div>
        </div>

        <div className="sm:col-span-2 pt-2 border-t border-ocean/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="text-slate-500">No. HP / WhatsApp Aktif: </span>
            <strong className="font-mono text-ocean tabular-nums">{reg.parentPhone}</strong>
          </div>
          {reg.guardianName && (
            <div>
              <span className="text-slate-500">Wali: </span>
              <strong className="text-ocean">{reg.guardianName}</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
