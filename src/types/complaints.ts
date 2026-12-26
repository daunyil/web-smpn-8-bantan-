export type ComplaintCategory =
  | 'Akademik'
  | 'Sarana & Prasarana'
  | 'Kesiswaan & BK'
  | 'Administrasi & TU'
  | 'Saran & Apresiasi';

export type ComplaintReporterRole =
  | 'Orang Tua / Wali'
  | 'Siswa'
  | 'Masyarakat / Komite'
  | 'Lainnya';

export type ComplaintStatus = 'BARU' | 'DIPROSES' | 'SELESAI';

export interface SchoolComplaint {
  id: string;
  ticketCode: string; // e.g. ADU-2026-001
  category: ComplaintCategory;
  reporterName: string;
  reporterRole: ComplaintReporterRole;
  reporterContact?: string; // Private: visible to staff only, stripped in public tracking
  isAnonymous: boolean;
  subject: string;
  message: string;
  status: ComplaintStatus;
  adminResponse: string;
  respondedBy?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicComplaintTicket {
  ticketCode: string;
  category: ComplaintCategory;
  reporterLabel: string;
  reporterRole: ComplaintReporterRole;
  isAnonymous: boolean;
  subject: string;
  message: string;
  status: ComplaintStatus;
  adminResponse: string;
  respondedBy?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
}
