export type SpmbMode = 'DUAL' | 'INTEGRASI_DAERAH' | 'MANDIRI';
export type SpmbPathway = 'Zonasi' | 'Afirmasi' | 'Prestasi' | 'Perpindahan Orang Tua';
export type SpmbStatus = 'MENUNGGU_VERIFIKASI' | 'DISETUJUI' | 'REVISI_BERKAS';

export type SpmbDocumentKind = 'KK' | 'AKTA' | 'SKL' | 'PAS_FOTO';

export interface SpmbDocumentMeta {
  kind: SpmbDocumentKind;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  previewDataUrl?: string;
}

export type DapodikReligion =
  | 'Islam'
  | 'Kristen Protestan'
  | 'Katolik'
  | 'Hindu'
  | 'Buddha'
  | 'Khonghucu';

export type DapodikResidenceType =
  | 'Bersama Orang Tua'
  | 'Wali'
  | 'Kos'
  | 'Asrama'
  | 'Panti Asuhan'
  | 'Lainnya';

export type DapodikTransportMode =
  | 'Jalan Kaki'
  | 'Sepeda'
  | 'Sepeda Motor / Antar Jemput'
  | 'Angkutan Umum'
  | 'Perahu / Sampan'
  | 'Lainnya';

export type DapodikEducationLevel =
  | 'Tidak Sekolah'
  | 'SD / Sederajat'
  | 'SMP / Sederajat'
  | 'SMA / Sederajat'
  | 'D1–D3'
  | 'S1'
  | 'S2 / S3';

export type DapodikIncomeBracket =
  | 'Tidak Berpenghasilan'
  | 'Kurang dari Rp 500.000'
  | 'Rp 500.000 – Rp 999.999'
  | 'Rp 1.000.000 – Rp 1.999.999'
  | 'Rp 2.000.000 – Rp 4.999.999'
  | 'Rp 5.000.000 – Rp 20.000.000'
  | 'Lebih dari Rp 20.000.000';

export interface SpmbRegistration {
  id: string;
  registrationNumber: string;
  studentName: string;
  nisn: string;
  nik?: string; // 16-digit NIK Calon Peserta Didik (Wajib Dapodik)
  kkNumber?: string; // 16-digit Nomor Kartu Keluarga (Wajib Dapodik)
  birthPlace?: string; // Tempat Lahir sesuai Akta
  birthDate: string;
  gender: 'L' | 'P';
  religion?: DapodikReligion;
  birthOrder?: number; // Anak ke-berapa sesuai KK
  siblingsCount?: number; // Jumlah saudara kandung
  birthCertRegNo?: string; // Nomor Registrasi Akta Lahir (opsional)
  kpsPkhKipNumber?: string; // Nomor KIP / PKH / KKS (opsional)
  originSchool: string;
  originSchoolNpsn?: string; // NPSN SD/MI Asal (8 digit, opsional)
  parentName: string; // Nama kontak utama orang tua/wali (sinkron dengan Ayah/Ibu)
  parentPhone: string;
  address: string;
  rt?: string;
  rw?: string;
  village?: string; // Desa / Kelurahan
  district?: string; // Kecamatan
  postalCode?: string; // Kode Pos (5 digit)
  residenceType?: DapodikResidenceType;
  transportMode?: DapodikTransportMode;
  distanceToSchoolKm?: number;
  travelTimeMinutes?: number;
  heightCm?: number; // Data periodik Dapodik: Tinggi badan (cm)
  weightKg?: number; // Data periodik Dapodik: Berat badan (kg)
  fatherName?: string;
  fatherNik?: string;
  fatherBirthYear?: string;
  fatherEducation?: DapodikEducationLevel;
  fatherOccupation?: string;
  fatherIncome?: DapodikIncomeBracket;
  motherName?: string; // Wajib validasi VervalPD / Dapodik
  motherNik?: string;
  motherBirthYear?: string;
  motherEducation?: DapodikEducationLevel;
  motherOccupation?: string;
  motherIncome?: DapodikIncomeBracket;
  guardianName?: string;
  pathway: SpmbPathway;
  documents: SpmbDocumentMeta[];
  status: SpmbStatus;
  reviewNote: string;
  createdAt: string;
  updatedAt: string;
}
