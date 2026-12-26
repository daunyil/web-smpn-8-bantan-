export type StaffRole =
  | 'SUPER_ADMIN'
  | 'KEPALA_SEKOLAH'
  | 'BENDAHARA'
  | 'ADMIN_GURU'
  | 'GURU_BK'
  | 'OSIS';

export type TeacherCategory = 'mapel' | 'wali' | 'staf';

export interface Teacher {
  id: string;
  name: string;
  role: string;
  subject: string;
  badge: string;
  category: TeacherCategory;
  nip: string;
  showNipPublic: boolean;
  education: string;
  photo?: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRoles: StaffRole[];
  module: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface StaffUserPublic {
  id: string;
  username: string;
  displayName: string;
  roles: StaffRole[];
  active: boolean;
  createdAt: string;
}
