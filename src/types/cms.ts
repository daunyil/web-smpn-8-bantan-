import type { PublicFinanceSummary, PushNotificationRecord } from './finance';
import type { Announcement, GalleryItem, MadingArticle, SchoolEvent } from './public';
import type { AcademicSemester, Classroom } from './siakad';
import type { SpmbMode } from './spmb';
import type { StaffRole, Teacher } from './staff';

export type LandingSectionKey =
  | 'showPrincipal'
  | 'showVisionMission'
  | 'showHighlights'
  | 'showTeachers'
  | 'showGallery'
  | 'showMading'
  | 'showFinancePublic'
  | 'showSpmbBanner';

export interface SiteSettings {
  schoolName: string;
  npsn: string;
  accreditation: string;
  establishedYear: number;
  dapodikStudentTotal: number;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroImage: string;
  principalName: string;
  principalTitle: string;
  principalQuote: string;
  principalMessage: string;
  principalPhoto: string;
  teachersGroupPhoto: string;
  teachersGroupCaption?: string;
  vision: string;
  missions: { title: string; description: string }[];
  whatsapp: string;
  email: string;
  address: string;
  mapsUrl: string;
  spmbPortalUrl: string;
  kubukuUrl: string;
  spmbMode: SpmbMode;
  spmbAcademicYear: string;
  activeSemester: AcademicSemester;
  spmbScheduleText: string;
  accentColor: string;
  sections: {
    showAnnouncementBar: boolean;
    showPrincipal: boolean;
    showVisionMission: boolean;
    showHighlights: boolean;
    showTeachers: boolean;
    showGallery: boolean;
    showMading: boolean;
    showFinancePublic: boolean;
    showSpmbBanner: boolean;
  };
  sectionOrder?: LandingSectionKey[];
  showPantunCorner?: boolean;
  featuredPantun?: string;
}

export interface PublicBootstrapPayload {
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  teachers: Teacher[];
  gallery: GalleryItem[];
  mading: MadingArticle[];
  classrooms: Classroom[];
  financePublic: PublicFinanceSummary;
  notificationsPublic: PushNotificationRecord[];
  stats: {
    studentsCount: number;
    teachersCount: number;
    rombelCount: number;
    establishedYear: number;
  };
}

export type CmsSubTab =
  | 'rutin'
  | 'hero'
  | 'sambutan'
  | 'pengumuman'
  | 'galeri'
  | 'seksi'
  | 'spmb'
  | 'riwayat';

export interface CmsRevision {
  id: string;
  createdAt: string;
  actorName: string;
  actorRoles: StaffRole[];
  summary: string;
  changedFields: string[];
  snapshot: SiteSettings;
}

export interface MediaLibraryAsset {
  id: string;
  url: string;
  label: string;
  category: 'Aset Resmi' | 'Hero & Identitas' | 'Galeri' | 'Guru & Staf' | 'Mading OSIS';
  usages: string[];
  isPreset: boolean;
}
