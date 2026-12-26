import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  MessageCircle,
  Printer,
  Search,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  DapodikEducationLevel,
  DapodikIncomeBracket,
  DapodikReligion,
  DapodikResidenceType,
  DapodikTransportMode,
  SiteSettings,
  SpmbDocumentKind,
  SpmbDocumentMeta,
  SpmbPathway,
  SpmbRegistration,
} from '../types';
import { apiRequest, ApiError } from '../lib/api';
import {
  ALLOWED_SPMB_MIME_TYPES,
  DAPODIK_EDUCATION_LEVELS,
  DAPODIK_INCOME_BRACKETS,
  DAPODIK_OCCUPATIONS,
  DAPODIK_RELIGIONS,
  DAPODIK_RESIDENCE_TYPES,
  DAPODIK_TRANSPORT_MODES,
  evaluateSpmbCompleteness,
  MAX_SPMB_FILE_BYTES,
  SPMB_DOCUMENT_SLOTS,
} from '../lib/schoolLogic';

interface SpmbPageProps {
  settings: SiteSettings;
}

const PATHWAYS: { name: SpmbPathway; quota: string; detail: string }[] = [
  {
    name: 'Zonasi',
    quota: 'Minimal 50%',
    detail: 'Prioritas calon peserta didik yang berdomisili di Desa Muntai dan wilayah sekitar Kecamatan Bantan.',
  },
  {
    name: 'Afirmasi',
    quota: 'Minimal 15%',
    detail: 'Diperuntukkan bagi keluarga penerima bantuan pendidikan (KIP/PKH/DTKS) dan penyandang disabilitas.',
  },
  {
    name: 'Prestasi',
    quota: 'Hingga 30%',
    detail: 'Berdasarkan nilai rapor kelas IV–VI SD/MI atau piagam kejuaraan akademik, olahraga, dan seni.',
  },
  {
    name: 'Perpindahan Orang Tua',
    quota: 'Maksimal 5%',
    detail: 'Bagi calon siswa yang mengikuti perpindahan tugas orang tua/wali dibuktikan dengan surat penugasan.',
  },
];

function formatFullAddress(reg: SpmbRegistration): string {
  const parts = [reg.address];
  if (reg.rt || reg.rw) {
    parts.push(`RT ${reg.rt || '—'} / RW ${reg.rw || '—'}`);
  }
  if (reg.village) parts.push(reg.village);
  if (reg.district) parts.push(`Kec. ${reg.district}`);
  if (reg.postalCode) parts.push(reg.postalCode);
  return parts.filter(Boolean).join(', ');
}

export const SpmbPage: React.FC<SpmbPageProps> = ({ settings }) => {
  const [activeTab, setActiveTab] = useState<'daftar' | 'status'>('daftar');

  // 01. Identitas Calon Peserta Didik (Standar Dapodik F-PD)
  const [studentName, setStudentName] = useState('');
  const [gender, setGender] = useState<'L' | 'P'>('L');
  const [nisn, setNisn] = useState('');
  const [nik, setNik] = useState('');
  const [kkNumber, setKkNumber] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [religion, setReligion] = useState<DapodikReligion>('Islam');
  const [birthOrder, setBirthOrder] = useState('1');
  const [siblingsCount, setSiblingsCount] = useState('1');
  const [birthCertRegNo, setBirthCertRegNo] = useState('');
  const [kpsPkhKipNumber, setKpsPkhKipNumber] = useState('');

  // 02. Alamat Domisili & Data Periodik Dapodik
  const [address, setAddress] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [village, setVillage] = useState('Desa Muntai');
  const [district, setDistrict] = useState('Bantan');
  const [postalCode, setPostalCode] = useState('28763');
  const [residenceType, setResidenceType] = useState<DapodikResidenceType>('Bersama Orang Tua');
  const [transportMode, setTransportMode] = useState<DapodikTransportMode>('Sepeda');
  const [distanceToSchoolKm, setDistanceToSchoolKm] = useState('');
  const [travelTimeMinutes, setTravelTimeMinutes] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');

  // 03. Asal Sekolah & Jalur Pendaftaran
  const [originSchool, setOriginSchool] = useState('');
  const [originSchoolNpsn, setOriginSchoolNpsn] = useState('');
  const [pathway, setPathway] = useState<SpmbPathway>('Zonasi');

  // 04. Data Orang Tua / Wali (Ayah & Ibu Kandung)
  const [fatherName, setFatherName] = useState('');
  const [fatherNik, setFatherNik] = useState('');
  const [fatherBirthYear, setFatherBirthYear] = useState('');
  const [fatherEducation, setFatherEducation] = useState<DapodikEducationLevel>('SMA / Sederajat');
  const [fatherOccupation, setFatherOccupation] = useState('Nelayan');
  const [fatherIncome, setFatherIncome] = useState<DapodikIncomeBracket>('Rp 1.000.000 – Rp 1.999.999');

  const [motherName, setMotherName] = useState('');
  const [motherNik, setMotherNik] = useState('');
  const [motherBirthYear, setMotherBirthYear] = useState('');
  const [motherEducation, setMotherEducation] = useState<DapodikEducationLevel>('SMA / Sederajat');
  const [motherOccupation, setMotherOccupation] = useState('Ibu Rumah Tangga / Tidak Bekerja');
  const [motherIncome, setMotherIncome] = useState<DapodikIncomeBracket>('Tidak Berpenghasilan');

  const [guardianName, setGuardianName] = useState('');
  const [parentPhone, setParentPhone] = useState('');

  // 05. Berkas Persyaratan
  const [documents, setDocuments] = useState<SpmbDocumentMeta[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdReg, setCreatedReg] = useState<SpmbRegistration | null>(null);

  // Status Lookup State
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [foundReg, setFoundReg] = useState<SpmbRegistration | null>(null);

  const formCompleteness = useMemo(() => evaluateSpmbCompleteness(documents), [documents]);

  const handleFileAttach = (kind: SpmbDocumentKind, file: File | null) => {
    setFormError('');
    if (!file) return;
    if (!ALLOWED_SPMB_MIME_TYPES.includes(file.type.toLowerCase())) {
      setFormError(`Berkas ${file.name} ditolak: format harus PDF, JPG, atau PNG.`);
      return;
    }
    if (file.size > MAX_SPMB_FILE_BYTES) {
      setFormError(`Berkas ${file.name} melebihi batas maksimal 2 MB.`);
      return;
    }

    const baseDoc: SpmbDocumentMeta = {
      kind,
      fileName: file.name,
      sizeBytes: file.size,
      mimeType: file.type,
    };

    if (file.type.toLowerCase().startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const previewDataUrl = typeof reader.result === 'string' ? reader.result : undefined;
        setDocuments((prev) => [
          ...prev.filter((d) => d.kind !== kind),
          { ...baseDoc, previewDataUrl },
        ]);
      };
      reader.readAsDataURL(file);
    } else {
      setDocuments((prev) => [...prev.filter((d) => d.kind !== kind), baseDoc]);
    }
  };

  const handleRemoveFile = (kind: SpmbDocumentKind) => {
    setDocuments((prev) => prev.filter((d) => d.kind !== kind));
  };

  const resetForm = () => {
    setStudentName('');
    setGender('L');
    setNisn('');
    setNik('');
    setKkNumber('');
    setBirthPlace('');
    setBirthDate('');
    setReligion('Islam');
    setBirthOrder('1');
    setSiblingsCount('1');
    setBirthCertRegNo('');
    setKpsPkhKipNumber('');
    setAddress('');
    setRt('');
    setRw('');
    setVillage('Desa Muntai');
    setDistrict('Bantan');
    setPostalCode('28763');
    setResidenceType('Bersama Orang Tua');
    setTransportMode('Sepeda');
    setDistanceToSchoolKm('');
    setTravelTimeMinutes('');
    setHeightCm('');
    setWeightKg('');
    setOriginSchool('');
    setOriginSchoolNpsn('');
    setPathway('Zonasi');
    setFatherName('');
    setFatherNik('');
    setFatherBirthYear('');
    setFatherEducation('SMA / Sederajat');
    setFatherOccupation('Nelayan');
    setFatherIncome('Rp 1.000.000 – Rp 1.999.999');
    setMotherName('');
    setMotherNik('');
    setMotherBirthYear('');
    setMotherEducation('SMA / Sederajat');
    setMotherOccupation('Ibu Rumah Tangga / Tidak Bekerja');
    setMotherIncome('Tidak Berpenghasilan');
    setGuardianName('');
    setParentPhone('');
    setDocuments([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (documents.length === 0) {
      setFormError('Lampirkan minimal 1 berkas (Kartu Keluarga, Akta Kelahiran, atau SKL/Rapor).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ registration: SpmbRegistration }>('/api/public/spmb/register', {
        method: 'POST',
        body: {
          studentName,
          gender,
          nisn,
          nik,
          kkNumber,
          birthPlace,
          birthDate,
          religion,
          birthOrder: Number(birthOrder),
          siblingsCount: siblingsCount === '' ? 0 : Number(siblingsCount),
          birthCertRegNo,
          kpsPkhKipNumber,
          address,
          rt,
          rw,
          village,
          district,
          postalCode,
          residenceType,
          transportMode,
          distanceToSchoolKm,
          travelTimeMinutes,
          heightCm,
          weightKg,
          originSchool,
          originSchoolNpsn,
          pathway,
          fatherName,
          fatherNik,
          fatherBirthYear,
          fatherEducation,
          fatherOccupation,
          fatherIncome,
          motherName,
          motherNik,
          motherBirthYear,
          motherEducation,
          motherOccupation,
          motherIncome,
          guardianName,
          parentName: guardianName.trim() || fatherName.trim() || motherName.trim(),
          parentPhone,
          documents,
        },
      });
      setCreatedReg(res.registration);
      resetForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gagal mengirim pendaftaran SPMB.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusLookup = async (e: React.FormEvent, preset?: string) => {
    e.preventDefault();
    const code = (preset ?? lookupQuery).trim();
    if (!code) {
      setLookupError('Masukkan nomor registrasi (contoh: SPMB-2026-0001) atau NISN.');
      return;
    }
    setLookupQuery(code);
    setLookupError('');
    setLookupLoading(true);
    try {
      const res = await apiRequest<{ registration: SpmbRegistration }>(
        `/api/public/spmb/status/${encodeURIComponent(code)}`
      );
      setFoundReg(res.registration);
    } catch (err) {
      setFoundReg(null);
      setLookupError(err instanceof ApiError ? err.message : 'Data pendaftaran tidak ditemukan.');
    } finally {
      setLookupLoading(false);
    }
  };

  const statusMeta = (status: SpmbRegistration['status']) => {
    if (status === 'DISETUJUI') {
      return { label: 'Berkas Disetujui', color: 'text-leaf', bg: 'bg-emerald-50 border-emerald-200' };
    }
    if (status === 'REVISI_BERKAS') {
      return { label: 'Perlu Revisi Berkas', color: 'text-crimson', bg: 'bg-red-50 border-red-200' };
    }
    return { label: 'Menunggu Verifikasi Panitia', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' };
  };

  const waHref = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
    'Halo Panitia SPMB SMPN 8 Bantan, saya ingin berkonsultasi mengenai pendaftaran peserta didik baru.'
  )}`;

  const showRegionPortal = settings.spmbMode === 'DUAL' || settings.spmbMode === 'INTEGRASI_DAERAH';
  const showMandiriForm = settings.spmbMode === 'DUAL' || settings.spmbMode === 'MANDIRI';

  const renderReceiptCard = (reg: SpmbRegistration, isPublicLookup = false) => {
    const st = statusMeta(reg.status);
    const comp = evaluateSpmbCompleteness(reg.documents);
    const birthLine = reg.birthPlace ? `${reg.birthPlace}, ${reg.birthDate}` : reg.birthDate;
    const periodicParts = [
      reg.heightCm ? `Tinggi ${reg.heightCm} cm` : null,
      reg.weightKg ? `Berat ${reg.weightKg} kg` : null,
      reg.distanceToSchoolKm !== undefined ? `Jarak ${reg.distanceToSchoolKm} km` : null,
      reg.travelTimeMinutes ? `Waktu ${reg.travelTimeMinutes} mnt` : null,
    ].filter(Boolean);

    return (
      <div className="rounded-2xl bg-white border border-slate-300 print:border-slate-500 print:rounded-none p-6 sm:p-8 space-y-6">
        {/* Official Kop Surat Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-ocean pb-5">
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
            <dd className="font-mono font-medium text-ocean mt-0.5 tabular-nums">
              {reg.nik || '—'}
            </dd>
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
            <dt className="text-xs text-slate-500">Asal Sekolah (SD/MI) & NPSN</dt>
            <dd className="font-semibold text-ocean mt-0.5">
              {reg.originSchool}
              {reg.originSchoolNpsn ? (
                <span className="font-mono text-xs text-slate-500"> · NPSN {reg.originSchoolNpsn}</span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Tempat Tinggal & Transportasi</dt>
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
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2 px-3.5">Jenis Berkas</th>
                  <th className="py-2 px-3.5">Sifat</th>
                  <th className="py-2 px-3.5">Status</th>
                  <th className="py-2 px-3.5">Nama File &amp; Ukuran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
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
              Desa Muntai, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              <br />
              Panitia Verifikasi SPMB {settings.schoolName}
            </div>
            <div className="font-semibold">____________________________</div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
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

  return (
    <main className="pt-28 sm:pt-30 pb-20 bg-slate-50 min-h-screen print:pt-4 print:pb-4 print:bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <section className="rounded-2xl bg-ocean text-white p-7 sm:p-10 space-y-4 no-print">
          <div className="text-xs sm:text-sm font-bold text-gold">
            Sistem Penerimaan Murid Baru (Standar Dapodik F-PD) · Tahun Ajaran {settings.spmbAcademicYear}
          </div>
          <h1 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">
            Portal SPMB Online {settings.schoolName}
          </h1>
          <p className="text-sm sm:text-base text-blue-100 max-w-3xl leading-relaxed">
            {settings.spmbScheduleText}. Formulir pra-pendaftaran telah diselaraskan dengan kolom wajib Formulir Peserta Didik (F-PD) Dapodik agar data calon siswa siap ditarik operator saat daftar ulang.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            {showRegionPortal && (
              <a
                href={settings.spmbPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-sm"
              >
                <span>Portal SPMB Disdik Bengkalis</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold text-sm border border-white/25"
            >
              <MessageCircle className="w-4 h-4 text-gold" />
              <span>Bantuan Panitia via WhatsApp</span>
            </a>
          </div>
        </section>

        {/* 4 Jalur Penerimaan */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          {PATHWAYS.map((p) => (
            <div key={p.name} className="rounded-xl bg-white border border-slate-200 p-5 space-y-2">
              <div className="text-xs font-bold text-bantan">{p.quota}</div>
              <h2 className="font-heading font-bold text-base text-ocean">Jalur {p.name}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{p.detail}</p>
            </div>
          ))}
        </section>

        {/* Tabs: Formulir vs Cek Status */}
        {showMandiriForm && (
          <section className="space-y-6">
            <div
              role="tablist"
              aria-label="Layanan SPMB Mandiri"
              className="inline-flex p-1 bg-slate-200 rounded-lg no-print"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'daftar'}
                onClick={() => setActiveTab('daftar')}
                className={`px-5 py-2.5 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === 'daftar' ? 'bg-white text-ocean shadow-xs' : 'text-slate-600 hover:text-ocean'
                }`}
              >
                Formulir Pra-Pendaftaran (Dapodik)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'status'}
                onClick={() => setActiveTab('status')}
                className={`px-5 py-2.5 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === 'status' ? 'bg-white text-ocean shadow-xs' : 'text-slate-600 hover:text-ocean'
                }`}
              >
                Cek Status &amp; Cetak Kartu
              </button>
            </div>

            {activeTab === 'daftar' && (
              <div className="space-y-6">
                {createdReg ? (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between gap-4 no-print">
                      <div className="flex items-center gap-2.5 text-sm font-semibold text-leaf">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>
                          Pendaftaran berhasil dicatat! Simpan nomor registrasi{' '}
                          <strong className="font-mono">{createdReg.registrationNumber}</strong> untuk memantau verifikasi.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCreatedReg(null)}
                        className="text-xs font-bold text-ocean hover:underline shrink-0 cursor-pointer"
                      >
                        Daftar Siswa Lain
                      </button>
                    </div>
                    {renderReceiptCard(createdReg, false)}
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-8"
                  >
                    <div className="border-b border-slate-200 pb-5">
                      <h2 className="font-heading font-bold text-xl sm:text-2xl text-ocean">
                        Formulir Pra-Pendaftaran Calon Peserta Didik Baru (F-PD Dapodik)
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        Siapkan Kartu Keluarga (KK), Akta Kelahiran, dan Rapor/SKL SD/MI sebelum mengisi. Kolom bertanda <span className="font-semibold text-ocean">*</span> wajib diisi untuk validasi VervalPD &amp; Dapodik.
                      </p>
                    </div>

                    {formError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-sm text-crimson"
                      >
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <span>{formError}</span>
                      </div>
                    )}

                    {/* BAGIAN 01: IDENTITAS CALON PESERTA DIDIK */}
                    <div className="space-y-4">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-bold text-bantan">01</span>
                        <div>
                          <h3 className="font-heading font-bold text-base sm:text-lg text-ocean">
                            Identitas Calon Peserta Didik (Sesuai KK &amp; Akta Kelahiran)
                          </h3>
                          <p className="text-xs text-slate-500">
                            Pastikan ejaan nama, 10 digit NISN, serta 16 digit NIK dan No. KK sama persis dengan dokumen kependudukan.
                          </p>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        <div className="sm:col-span-2">
                          <label htmlFor="spmb-name" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Nama Lengkap Calon Siswa *
                          </label>
                          <input
                            id="spmb-name"
                            type="text"
                            required
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            placeholder="Sesuai Akta Kelahiran / Ijazah SD"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-gender" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Jenis Kelamin *
                          </label>
                          <select
                            id="spmb-gender"
                            value={gender}
                            onChange={(e) => setGender(e.target.value as 'L' | 'P')}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                          >
                            <option value="L">Laki-laki</option>
                            <option value="P">Perempuan</option>
                          </select>
                        </div>

                        <div>
                          <label htmlFor="spmb-nisn" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            NISN (10 Digit) *
                          </label>
                          <input
                            id="spmb-nisn"
                            type="text"
                            required
                            inputMode="numeric"
                            minLength={10}
                            maxLength={10}
                            value={nisn}
                            onChange={(e) => setNisn(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="Contoh: 0148009200"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-nik" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            NIK Calon Siswa (16 Digit) *
                          </label>
                          <input
                            id="spmb-nik"
                            type="text"
                            required
                            inputMode="numeric"
                            minLength={16}
                            maxLength={16}
                            value={nik}
                            onChange={(e) => setNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                            placeholder="16 digit NIK di KK"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-kk" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Nomor Kartu Keluarga (16 Digit) *
                          </label>
                          <input
                            id="spmb-kk"
                            type="text"
                            required
                            inputMode="numeric"
                            minLength={16}
                            maxLength={16}
                            value={kkNumber}
                            onChange={(e) => setKkNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                            placeholder="16 digit No. KK"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-birthplace" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Tempat Lahir *
                          </label>
                          <input
                            id="spmb-birthplace"
                            type="text"
                            required
                            value={birthPlace}
                            onChange={(e) => setBirthPlace(e.target.value)}
                            placeholder="Contoh: Bengkalis"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-dob" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Tanggal Lahir *
                          </label>
                          <input
                            id="spmb-dob"
                            type="date"
                            required
                            value={birthDate}
                            onChange={(e) => setBirthDate(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-religion" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Agama *
                          </label>
                          <select
                            id="spmb-religion"
                            value={religion}
                            onChange={(e) => setReligion(e.target.value as DapodikReligion)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                          >
                            {DAPODIK_RELIGIONS.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="spmb-birthorder" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Anak ke- *
                            </label>
                            <input
                              id="spmb-birthorder"
                              type="number"
                              min={1}
                              max={20}
                              required
                              value={birthOrder}
                              onChange={(e) => setBirthOrder(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>
                          <div>
                            <label htmlFor="spmb-siblings" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Jml Saudara
                            </label>
                            <input
                              id="spmb-siblings"
                              type="number"
                              min={0}
                              max={20}
                              value={siblingsCount}
                              onChange={(e) => setSiblingsCount(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>
                        </div>

                        <div>
                          <label htmlFor="spmb-akta-no" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            No. Registrasi Akta Lahir <span className="text-slate-400 font-normal">(Opsional)</span>
                          </label>
                          <input
                            id="spmb-akta-no"
                            type="text"
                            value={birthCertRegNo}
                            onChange={(e) => setBirthCertRegNo(e.target.value)}
                            placeholder="Nomor di bagian atas Akta"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-kip" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            No. KIP / PKH / KKS <span className="text-slate-400 font-normal">(Opsional)</span>
                          </label>
                          <input
                            id="spmb-kip"
                            type="text"
                            value={kpsPkhKipNumber}
                            onChange={(e) => setKpsPkhKipNumber(e.target.value)}
                            placeholder="Kosongkan jika bukan penerima"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-bantan"
                          />
                        </div>
                      </div>
                    </div>

                    {/* BAGIAN 02: ALAMAT DOMISILI & DATA PERIODIK DAPODIK */}
                    <div className="pt-6 border-t border-slate-200 space-y-4">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-bold text-bantan">02</span>
                        <div>
                          <h3 className="font-heading font-bold text-base sm:text-lg text-ocean">
                            Alamat Domisili &amp; Data Periodik Siswa
                          </h3>
                          <p className="text-xs text-slate-500">
                            Digunakan untuk pemetaan jalur Zonasi dan isian data periodik (tinggi, berat, jarak tempuh) pada Dapodik.
                          </p>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4 sm:gap-5">
                        <div className="sm:col-span-2 lg:col-span-4">
                          <label htmlFor="spmb-address" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Alamat Jalan / Dusun / Gang *
                          </label>
                          <input
                            id="spmb-address"
                            type="text"
                            required
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Contoh: Jl. Parit Tengah Dusun Tengah"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-rt" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            RT *
                          </label>
                          <input
                            id="spmb-rt"
                            type="text"
                            required
                            inputMode="numeric"
                            maxLength={3}
                            value={rt}
                            onChange={(e) => setRt(e.target.value.replace(/\D/g, '').slice(0, 3))}
                            placeholder="02"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-rw" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            RW *
                          </label>
                          <input
                            id="spmb-rw"
                            type="text"
                            required
                            inputMode="numeric"
                            maxLength={3}
                            value={rw}
                            onChange={(e) => setRw(e.target.value.replace(/\D/g, '').slice(0, 3))}
                            placeholder="01"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div className="lg:col-span-2">
                          <label htmlFor="spmb-village" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Desa / Kelurahan *
                          </label>
                          <input
                            id="spmb-village"
                            type="text"
                            required
                            value={village}
                            onChange={(e) => setVillage(e.target.value)}
                            placeholder="Desa Muntai"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div className="lg:col-span-2">
                          <label htmlFor="spmb-district" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Kecamatan *
                          </label>
                          <input
                            id="spmb-district"
                            type="text"
                            required
                            value={district}
                            onChange={(e) => setDistrict(e.target.value)}
                            placeholder="Bantan"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div className="lg:col-span-2">
                          <label htmlFor="spmb-postal" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Kode Pos <span className="text-slate-400 font-normal">(5 Digit)</span>
                          </label>
                          <input
                            id="spmb-postal"
                            type="text"
                            inputMode="numeric"
                            maxLength={5}
                            value={postalCode}
                            onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                            placeholder="28763"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div className="lg:col-span-3">
                          <label htmlFor="spmb-residence" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Jenis Tempat Tinggal *
                          </label>
                          <select
                            id="spmb-residence"
                            value={residenceType}
                            onChange={(e) => setResidenceType(e.target.value as DapodikResidenceType)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                          >
                            {DAPODIK_RESIDENCE_TYPES.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lg:col-span-3">
                          <label htmlFor="spmb-transport" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Moda Transportasi ke Sekolah *
                          </label>
                          <select
                            id="spmb-transport"
                            value={transportMode}
                            onChange={(e) => setTransportMode(e.target.value as DapodikTransportMode)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                          >
                            {DAPODIK_TRANSPORT_MODES.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lg:col-span-3 grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="spmb-distance" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Jarak ke Sekolah (km)
                            </label>
                            <input
                              id="spmb-distance"
                              type="number"
                              step="0.1"
                              min={0}
                              max={200}
                              value={distanceToSchoolKm}
                              onChange={(e) => setDistanceToSchoolKm(e.target.value)}
                              placeholder="Mis. 1.5"
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>
                          <div>
                            <label htmlFor="spmb-traveltime" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Waktu Tempuh (menit)
                            </label>
                            <input
                              id="spmb-traveltime"
                              type="number"
                              min={1}
                              max={300}
                              value={travelTimeMinutes}
                              onChange={(e) => setTravelTimeMinutes(e.target.value)}
                              placeholder="Mis. 10"
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>
                        </div>

                        <div className="lg:col-span-3 grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="spmb-height" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Tinggi Badan (cm)
                            </label>
                            <input
                              id="spmb-height"
                              type="number"
                              min={60}
                              max={230}
                              value={heightCm}
                              onChange={(e) => setHeightCm(e.target.value)}
                              placeholder="Mis. 148"
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>
                          <div>
                            <label htmlFor="spmb-weight" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Berat Badan (kg)
                            </label>
                            <input
                              id="spmb-weight"
                              type="number"
                              min={12}
                              max={200}
                              value={weightKg}
                              onChange={(e) => setWeightKg(e.target.value)}
                              placeholder="Mis. 39"
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* BAGIAN 03: ASAL SEKOLAH & JALUR PENDAFTARAN */}
                    <div className="pt-6 border-t border-slate-200 space-y-4">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-bold text-bantan">03</span>
                        <div>
                          <h3 className="font-heading font-bold text-base sm:text-lg text-ocean">
                            Asal Sekolah &amp; Jalur Pendaftaran
                          </h3>
                          <p className="text-xs text-slate-500">
                            NPSN SD/MI asal mempermudah tarik data otomatis dari Dapodik jenjang sebelumnya.
                          </p>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        <div>
                          <label htmlFor="spmb-school" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Asal Sekolah (SD / MI) *
                          </label>
                          <input
                            id="spmb-school"
                            type="text"
                            required
                            value={originSchool}
                            onChange={(e) => setOriginSchool(e.target.value)}
                            placeholder="Contoh: SDN 14 Bantan"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-origin-npsn" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            NPSN SD/MI Asal <span className="text-slate-400 font-normal">(8 Digit, Opsional)</span>
                          </label>
                          <input
                            id="spmb-origin-npsn"
                            type="text"
                            inputMode="numeric"
                            maxLength={8}
                            value={originSchoolNpsn}
                            onChange={(e) => setOriginSchoolNpsn(e.target.value.replace(/\D/g, '').slice(0, 8))}
                            placeholder="Contoh: 10400814"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-pathway" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Jalur Pendaftaran *
                          </label>
                          <select
                            id="spmb-pathway"
                            value={pathway}
                            onChange={(e) => setPathway(e.target.value as SpmbPathway)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                          >
                            {PATHWAYS.map((p) => (
                              <option key={p.name} value={p.name}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* BAGIAN 04: DATA ORANG TUA / WALI (AYAH & IBU KANDUNG) */}
                    <div className="pt-6 border-t border-slate-200 space-y-6">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-bold text-bantan">04</span>
                        <div>
                          <h3 className="font-heading font-bold text-base sm:text-lg text-ocean">
                            Data Orang Tua / Wali (Ayah &amp; Ibu Kandung)
                          </h3>
                          <p className="text-xs text-slate-500">
                            Nama Ibu Kandung wajib ditulis sesuai Kartu Keluarga karena menjadi kunci utama validasi NISN &amp; VervalPD Dapodik.
                          </p>
                        </div>
                      </div>

                      {/* Sub-blok Ayah Kandung */}
                      <div className="space-y-3.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Data Ayah Kandung
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                          <div>
                            <label htmlFor="spmb-father-name" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Nama Ayah Kandung *
                            </label>
                            <input
                              id="spmb-father-name"
                              type="text"
                              required
                              value={fatherName}
                              onChange={(e) => setFatherName(e.target.value)}
                              placeholder="Sesuai Kartu Keluarga"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                            />
                          </div>

                          <div>
                            <label htmlFor="spmb-father-nik" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              NIK Ayah <span className="text-slate-400 font-normal">(16 Digit, Opsional)</span>
                            </label>
                            <input
                              id="spmb-father-nik"
                              type="text"
                              inputMode="numeric"
                              maxLength={16}
                              value={fatherNik}
                              onChange={(e) => setFatherNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                              placeholder="16 digit NIK Ayah"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>

                          <div>
                            <label htmlFor="spmb-father-year" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Tahun Lahir Ayah <span className="text-slate-400 font-normal">(Opsional)</span>
                            </label>
                            <input
                              id="spmb-father-year"
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={fatherBirthYear}
                              onChange={(e) => setFatherBirthYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                              placeholder="Contoh: 1981"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>

                          <div>
                            <label htmlFor="spmb-father-edu" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Pendidikan Terakhir Ayah *
                            </label>
                            <select
                              id="spmb-father-edu"
                              value={fatherEducation}
                              onChange={(e) => setFatherEducation(e.target.value as DapodikEducationLevel)}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                            >
                              {DAPODIK_EDUCATION_LEVELS.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="spmb-father-job" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Pekerjaan Ayah *
                            </label>
                            <select
                              id="spmb-father-job"
                              value={fatherOccupation}
                              onChange={(e) => setFatherOccupation(e.target.value)}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                            >
                              {DAPODIK_OCCUPATIONS.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="spmb-father-income" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Penghasilan Bulanan Ayah *
                            </label>
                            <select
                              id="spmb-father-income"
                              value={fatherIncome}
                              onChange={(e) => setFatherIncome(e.target.value as DapodikIncomeBracket)}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                            >
                              {DAPODIK_INCOME_BRACKETS.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Sub-blok Ibu Kandung */}
                      <div className="pt-4 border-t border-slate-100 space-y-3.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-bantan">
                          Data Ibu Kandung (Wajib Validasi VervalPD)
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                          <div>
                            <label htmlFor="spmb-mother-name" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Nama Ibu Kandung *
                            </label>
                            <input
                              id="spmb-mother-name"
                              type="text"
                              required
                              value={motherName}
                              onChange={(e) => setMotherName(e.target.value)}
                              placeholder="Sesuai Kartu Keluarga (wajib)"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                            />
                          </div>

                          <div>
                            <label htmlFor="spmb-mother-nik" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              NIK Ibu <span className="text-slate-400 font-normal">(16 Digit, Opsional)</span>
                            </label>
                            <input
                              id="spmb-mother-nik"
                              type="text"
                              inputMode="numeric"
                              maxLength={16}
                              value={motherNik}
                              onChange={(e) => setMotherNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                              placeholder="16 digit NIK Ibu"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>

                          <div>
                            <label htmlFor="spmb-mother-year" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Tahun Lahir Ibu <span className="text-slate-400 font-normal">(Opsional)</span>
                            </label>
                            <input
                              id="spmb-mother-year"
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={motherBirthYear}
                              onChange={(e) => setMotherBirthYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                              placeholder="Contoh: 1984"
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                            />
                          </div>

                          <div>
                            <label htmlFor="spmb-mother-edu" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Pendidikan Terakhir Ibu *
                            </label>
                            <select
                              id="spmb-mother-edu"
                              value={motherEducation}
                              onChange={(e) => setMotherEducation(e.target.value as DapodikEducationLevel)}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                            >
                              {DAPODIK_EDUCATION_LEVELS.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="spmb-mother-job" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Pekerjaan Ibu *
                            </label>
                            <select
                              id="spmb-mother-job"
                              value={motherOccupation}
                              onChange={(e) => setMotherOccupation(e.target.value)}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                            >
                              {DAPODIK_OCCUPATIONS.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="spmb-mother-income" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                              Penghasilan Bulanan Ibu *
                            </label>
                            <select
                              id="spmb-mother-income"
                              value={motherIncome}
                              onChange={(e) => setMotherIncome(e.target.value as DapodikIncomeBracket)}
                              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                            >
                              {DAPODIK_INCOME_BRACKETS.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Kontak Aktif & Wali */}
                      <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-2 gap-4 sm:gap-5">
                        <div>
                          <label htmlFor="spmb-phone" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Nomor HP / WhatsApp Aktif Orang Tua *
                          </label>
                          <input
                            id="spmb-phone"
                            type="tel"
                            required
                            value={parentPhone}
                            onChange={(e) => setParentPhone(e.target.value)}
                            placeholder="Contoh: 081276543210"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                          />
                        </div>

                        <div>
                          <label htmlFor="spmb-guardian" className="block text-xs sm:text-sm font-semibold text-ocean mb-1.5">
                            Nama Wali <span className="text-slate-400 font-normal">(Isi bila tidak tinggal bersama orang tua)</span>
                          </label>
                          <input
                            id="spmb-guardian"
                            type="text"
                            value={guardianName}
                            onChange={(e) => setGuardianName(e.target.value)}
                            placeholder="Kosongkan jika bersama orang tua"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                          />
                        </div>
                      </div>
                    </div>

                    {/* BAGIAN 05: UNGGAH BERKAS PERSYARATAN + PROGRES KELENGKAPAN */}
                    <div className="pt-6 border-t border-slate-200 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-xs font-bold text-bantan">05</span>
                          <div>
                            <h3 className="font-heading font-bold text-base sm:text-lg text-ocean">
                              Checklist &amp; Unggah Berkas Persyaratan (PDF / JPG / PNG · Maks. 2 MB)
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Lampirkan 3 berkas wajib (KK, Akta, SKL/Rapor) agar verifikasi panitia dapat langsung disetujui.
                            </p>
                          </div>
                        </div>
                        <div className="text-xs font-mono font-bold tabular-nums shrink-0">
                          <span className={formCompleteness.isComplete ? 'text-leaf' : 'text-bantan'}>
                            {formCompleteness.requiredAttached}/{formCompleteness.requiredTotal} Berkas Wajib ({formCompleteness.percentage}%)
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar Kelengkapan */}
                      <div className="space-y-1.5">
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              formCompleteness.isComplete ? 'bg-leaf' : 'bg-bantan'
                            }`}
                            style={{ width: `${formCompleteness.percentage}%` }}
                          />
                        </div>
                        {!formCompleteness.isComplete && (
                          <div className="text-xs text-slate-500">
                            Berkas wajib yang belum dilampirkan:{' '}
                            <strong className="text-ocean">
                              {formCompleteness.missingRequiredLabels.join(', ')}
                            </strong>
                          </div>
                        )}
                      </div>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        {SPMB_DOCUMENT_SLOTS.map((slot) => {
                          const attached = documents.find((d) => d.kind === slot.kind);
                          return (
                            <div
                              key={slot.kind}
                              className={`rounded-xl border border-dashed p-4 transition-colors flex flex-col justify-between gap-2.5 ${
                                attached
                                  ? 'border-leaf bg-emerald-50/50'
                                  : 'border-slate-300 hover:border-bantan bg-slate-50'
                              }`}
                            >
                              <label className="block cursor-pointer space-y-1.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-ocean">
                                    {attached ? (
                                      <FileCheck2 className="w-4 h-4 text-leaf shrink-0" />
                                    ) : (
                                      <Upload className="w-4 h-4 text-bantan shrink-0" />
                                    )}
                                    <span>{slot.label}</span>
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold uppercase shrink-0 ${
                                      slot.required ? 'text-crimson' : 'text-slate-500'
                                    }`}
                                  >
                                    {slot.required ? 'Wajib' : 'Opsional'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-600 truncate">
                                  {attached
                                    ? `${attached.fileName} (${Math.max(1, Math.round(attached.sizeBytes / 1024))} KB)`
                                    : 'Klik untuk pilih berkas...'}
                                </div>
                                <input
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png"
                                  className="sr-only"
                                  onChange={(e) => {
                                    handleFileAttach(slot.kind, e.target.files?.[0] || null);
                                    e.target.value = '';
                                  }}
                                />
                              </label>

                              {attached && (
                                <div className="flex items-center justify-between pt-2 border-t border-emerald-200/70">
                                  <span className="text-[11px] font-semibold text-leaf">
                                    Terlampir
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveFile(slot.kind)}
                                    aria-label={`Hapus berkas ${slot.label}`}
                                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-crimson cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Hapus</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                      <p className="text-xs text-slate-500">
                        Data pendaftaran standar Dapodik akan langsung masuk ke antrean verifikasi panitia SMPN 8 Bantan.
                      </p>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-7 py-3 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white font-heading font-bold text-sm cursor-pointer"
                      >
                        {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran SPMB'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {activeTab === 'status' && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => handleStatusLookup(e)}
                  className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-4 no-print"
                >
                  <h2 className="font-heading font-bold text-xl text-ocean">
                    Cek Status Verifikasi &amp; Cetak Kartu Bukti
                  </h2>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        aria-label="Nomor Registrasi atau NISN"
                        value={lookupQuery}
                        onChange={(e) => setLookupQuery(e.target.value)}
                        placeholder="Masukkan Nomor Registrasi (mis. SPMB-2026-0001) atau NISN"
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-bantan"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="px-6 py-3 rounded-lg bg-ocean hover:bg-bantan text-white font-heading font-bold text-sm whitespace-nowrap cursor-pointer"
                    >
                      {lookupLoading ? 'Mencari...' : 'Periksa Status'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Contoh nomor terdaftar:</span>
                    {['SPMB-2026-0001', 'SPMB-2026-0002', 'SPMB-2026-0003'].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={(e) => handleStatusLookup(e, sample)}
                        className="font-mono font-semibold text-bantan hover:underline cursor-pointer"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>

                  {lookupError && (
                    <div role="alert" className="text-sm text-crimson font-medium">
                      {lookupError}
                    </div>
                  )}
                </form>

                {foundReg && renderReceiptCard(foundReg, true)}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};
