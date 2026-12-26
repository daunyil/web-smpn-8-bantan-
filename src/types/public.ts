export type MadingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'REVISION_NEEDED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type MadingCategory =
  | 'Prestasi'
  | 'Literasi'
  | 'Kegiatan'
  | 'Opini'
  | 'Karya Sastra'
  | 'Poster Digital';

export type SchoolEventCategory = 'Akademik' | 'SPMB' | 'Kesiswaan' | 'Hari Besar' | 'Rapat';

export type AnnouncementUrgency = 'Biasa' | 'Penting' | 'Segera';

export interface AnnouncementAttachment {
  fileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  /** Server-only filename inside data/uploads/announcements (stripped from public/client payloads). */
  storageName?: string;
  /** Computed download URL served by GET /api/public/announcements/:id/attachment. */
  downloadUrl?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  dateLabel: string;
  isImportant: boolean;
  letterNumber?: string;
  letterUrgency?: AnnouncementUrgency;
  recipient?: string;
  attachment?: AnnouncementAttachment;
  createdAt: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  category: SchoolEventCategory;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  location: string;
  description: string;
  isPinned: boolean;
  isAnnual: boolean;
  academicYear: string;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  description: string;
  category: string;
  photo: string;
  createdAt: string;
}

export interface MadingReviewEntry {
  id: string;
  reviewerName: string;
  action: 'SUBMITTED' | 'APPROVED' | 'REVISION_REQUESTED' | 'ARCHIVED';
  note: string;
  timestamp: string;
}

export interface MadingArticle {
  id: string;
  title: string;
  category: MadingCategory;
  excerpt: string;
  body: string;
  authorStudentName: string;
  authorClass: string;
  submittedByUserId: string;
  photo: string;
  status: MadingStatus;
  revisionNote?: string;
  approvedByName?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  reviews: MadingReviewEntry[];
}
