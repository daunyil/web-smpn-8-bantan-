import type {
  DapodikEducationLevel,
  DapodikIncomeBracket,
  DapodikReligion,
  DapodikResidenceType,
  DapodikTransportMode,
  SpmbPathway,
  SpmbRegistration,
} from '../../types/spmb';

export const SPMB_DRAFT_KEY = 'smpn8_spmb_draft_v1';

export const PATHWAYS: { name: SpmbPathway; quota: string; detail: string }[] = [
  {
    name: 'Zonasi',
    quota: 'Minimal 50%',
    detail:
      'Prioritas calon peserta didik yang berdomisili di Desa Muntai dan wilayah sekitar Kecamatan Bantan.',
  },
  {
    name: 'Afirmasi',
    quota: 'Minimal 15%',
    detail:
      'Diperuntukkan bagi keluarga penerima bantuan pendidikan (KIP/PKH/DTKS) dan penyandang disabilitas.',
  },
  {
    name: 'Prestasi',
    quota: 'Hingga 30%',
    detail:
      'Berdasarkan nilai rapor kelas IV–VI SD/MI atau piagam kejuaraan akademik, olahraga, dan seni.',
  },
  {
    name: 'Perpindahan Orang Tua',
    quota: 'Maksimal 5%',
    detail:
      'Bagi calon siswa yang mengikuti perpindahan tugas orang tua/wali dibuktikan dengan surat penugasan.',
  },
];

export interface SpmbFormDraft {
  // 01. Identitas Calon Peserta Didik
  studentName: string;
  gender: 'L' | 'P';
  nisn: string;
  nik: string;
  kkNumber: string;
  birthPlace: string;
  birthDate: string;
  religion: DapodikReligion;
  birthOrder: string;
  siblingsCount: string;
  birthCertRegNo: string;
  kpsPkhKipNumber: string;
  // 02. Alamat Domisili & Data Periodik
  address: string;
  rt: string;
  rw: string;
  village: string;
  district: string;
  postalCode: string;
  residenceType: DapodikResidenceType;
  transportMode: DapodikTransportMode;
  distanceToSchoolKm: string;
  travelTimeMinutes: string;
  heightCm: string;
  weightKg: string;
  // 03. Asal Sekolah & Jalur
  originSchool: string;
  originSchoolNpsn: string;
  pathway: SpmbPathway;
  // 04. Data Orang Tua / Wali
  fatherName: string;
  fatherNik: string;
  fatherBirthYear: string;
  fatherEducation: DapodikEducationLevel;
  fatherOccupation: string;
  fatherIncome: DapodikIncomeBracket;
  motherName: string;
  motherNik: string;
  motherBirthYear: string;
  motherEducation: DapodikEducationLevel;
  motherOccupation: string;
  motherIncome: DapodikIncomeBracket;
  guardianName: string;
  parentPhone: string;
}

export const DEFAULT_SPMB_DRAFT: SpmbFormDraft = {
  studentName: '',
  gender: 'L',
  nisn: '',
  nik: '',
  kkNumber: '',
  birthPlace: '',
  birthDate: '',
  religion: 'Islam',
  birthOrder: '1',
  siblingsCount: '1',
  birthCertRegNo: '',
  kpsPkhKipNumber: '',
  address: '',
  rt: '',
  rw: '',
  village: 'Desa Muntai',
  district: 'Bantan',
  postalCode: '28763',
  residenceType: 'Bersama Orang Tua',
  transportMode: 'Sepeda',
  distanceToSchoolKm: '',
  travelTimeMinutes: '',
  heightCm: '',
  weightKg: '',
  originSchool: '',
  originSchoolNpsn: '',
  pathway: 'Zonasi',
  fatherName: '',
  fatherNik: '',
  fatherBirthYear: '',
  fatherEducation: 'SMA / Sederajat',
  fatherOccupation: 'Nelayan',
  fatherIncome: 'Rp 1.000.000 – Rp 1.999.999',
  motherName: '',
  motherNik: '',
  motherBirthYear: '',
  motherEducation: 'SMA / Sederajat',
  motherOccupation: 'Ibu Rumah Tangga / Tidak Bekerja',
  motherIncome: 'Tidak Berpenghasilan',
  guardianName: '',
  parentPhone: '',
};

const DRAFT_KEYS = Object.keys(DEFAULT_SPMB_DRAFT) as (keyof SpmbFormDraft)[];

export function hasSpmbDraftContent(draft: SpmbFormDraft): boolean {
  return DRAFT_KEYS.some((key) => draft[key] !== DEFAULT_SPMB_DRAFT[key]);
}

export function loadSpmbDraft(): { draft: SpmbFormDraft; restored: boolean } {
  if (typeof window === 'undefined') {
    return { draft: { ...DEFAULT_SPMB_DRAFT }, restored: false };
  }
  try {
    const raw = window.localStorage.getItem(SPMB_DRAFT_KEY);
    if (!raw) return { draft: { ...DEFAULT_SPMB_DRAFT }, restored: false };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { draft: { ...DEFAULT_SPMB_DRAFT }, restored: false };
    }
    const next: Record<string, string> = { ...DEFAULT_SPMB_DRAFT };
    for (const key of DRAFT_KEYS) {
      const val = parsed[key];
      if (typeof val === 'string') {
        next[key] = val;
      }
    }
    const draft = next as unknown as SpmbFormDraft;
    return { draft, restored: hasSpmbDraftContent(draft) };
  } catch {
    return { draft: { ...DEFAULT_SPMB_DRAFT }, restored: false };
  }
}

export function saveSpmbDraft(draft: SpmbFormDraft): boolean {
  if (typeof window === 'undefined') return false;
  try {
    // Strictly whitelist scalar text/select fields; never persist File or binary attachments
    const payload: Record<string, string> = {};
    for (const key of DRAFT_KEYS) {
      payload[key] = draft[key];
    }
    window.localStorage.setItem(SPMB_DRAFT_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSpmbDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SPMB_DRAFT_KEY);
  } catch {
    // ignore storage errors
  }
}

export function formatFullAddress(reg: SpmbRegistration): string {
  const parts = [reg.address];
  if (reg.rt || reg.rw) {
    parts.push(`RT ${reg.rt || '—'} / RW ${reg.rw || '—'}`);
  }
  if (reg.village) parts.push(reg.village);
  if (reg.district) parts.push(`Kec. ${reg.district}`);
  if (reg.postalCode) parts.push(reg.postalCode);
  return parts.filter(Boolean).join(', ');
}

export function getSpmbStatusMeta(status: SpmbRegistration['status']) {
  if (status === 'DISETUJUI') {
    return { label: 'Berkas Disetujui', color: 'text-leaf', bg: 'bg-emerald-50 border-emerald-200' };
  }
  if (status === 'REVISI_BERKAS') {
    return { label: 'Perlu Revisi Berkas', color: 'text-crimson', bg: 'bg-red-50 border-red-200' };
  }
  return {
    label: 'Menunggu Verifikasi Panitia',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200',
  };
}

export interface AgeWarningResult {
  age: number;
  message: string;
}

/**
 * Evaluates approximate student age against the active academic year start (July 1).
 * Returns a gentle non-blocking warning if outside normal SMP entry range (10–16 years).
 */
export function calculateStudentAgeWarning(
  birthDate: string,
  academicYear?: string
): AgeWarningResult | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [yStr, mStr, dStr] = birthDate.split('-');
  const birthYear = Number(yStr);
  const birthMonth = Number(mStr);
  const birthDay = Number(dStr);
  if (
    !Number.isFinite(birthYear) ||
    !Number.isFinite(birthMonth) ||
    !Number.isFinite(birthDay) ||
    birthYear < 1900
  ) {
    return null;
  }

  const yearMatch = academicYear?.match(/(\d{4})/);
  const refYear = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
  const refMonth = 7;
  const refDay = 1;

  let age = refYear - birthYear;
  if (refMonth < birthMonth || (refMonth === birthMonth && refDay < birthDay)) {
    age -= 1;
  }

  if (age < 10 || age > 16) {
    return {
      age,
      message: `Periksa kembali tahun lahir—usia terhitung ${age} tahun.`,
    };
  }
  return null;
}

export interface SpmbSectionProgressItem {
  id: string;
  num: string;
  label: string;
  complete: boolean;
}

export function evaluateSpmbSectionProgress(
  draft: SpmbFormDraft,
  requiredDocsComplete: boolean
): SpmbSectionProgressItem[] {
  const sec01Complete =
    Boolean(draft.studentName.trim()) &&
    Boolean(draft.gender) &&
    draft.nisn.length === 10 &&
    draft.nik.length === 16 &&
    draft.kkNumber.length === 16 &&
    Boolean(draft.birthPlace.trim()) &&
    Boolean(draft.birthDate) &&
    Boolean(draft.religion) &&
    Boolean(draft.birthOrder.trim()) &&
    Number(draft.birthOrder) >= 1;

  const sec02Complete =
    Boolean(draft.address.trim()) &&
    Boolean(draft.rt.trim()) &&
    Boolean(draft.rw.trim()) &&
    Boolean(draft.village.trim()) &&
    Boolean(draft.district.trim());

  const sec03Complete = Boolean(draft.originSchool.trim()) && Boolean(draft.pathway);

  const sec04Complete =
    Boolean(draft.fatherName.trim()) &&
    Boolean(draft.motherName.trim()) &&
    draft.parentPhone.trim().length >= 8;

  return [
    { id: 'spmb-sec-01', num: '01', label: 'Identitas', complete: sec01Complete },
    { id: 'spmb-sec-02', num: '02', label: 'Alamat', complete: sec02Complete },
    { id: 'spmb-sec-03', num: '03', label: 'Sekolah', complete: sec03Complete },
    { id: 'spmb-sec-04', num: '04', label: 'Orang Tua', complete: sec04Complete },
    { id: 'spmb-sec-05', num: '05', label: 'Berkas', complete: requiredDocsComplete },
  ];
}

