import type { PushNotificationRecord } from './finance';

export type ViolationSeverity = 'RINGAN' | 'SEDANG' | 'BERAT';
export type AttendanceStatus = 'HADIR' | 'SAKIT' | 'IZIN' | 'ALFA';
export type AcademicSemester = 'Ganjil' | 'Genap';

export interface Classroom {
  id: string;
  name: string;
  gradeLevel: 'VII' | 'VIII' | 'IX';
  homeroomTeacherId: string;
  homeroomTeacherName: string;
  academicYear: string;
}

export interface Student {
  id: string;
  nisn: string;
  name: string;
  birthDate: string; // YYYY-MM-DD
  gender: 'L' | 'P';
  classroomId: string;
  classroomName: string;
  parentName: string;
  parentPhone: string;
}

export interface ScheduleItem {
  id: string;
  classroomId: string;
  day: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  timeSlot: string;
  subject: string;
  teacherName: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classroomId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
  recordedBy: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  subject: string;
  semester: string;
  formative: number;
  summative: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  updatedAt: string;
}

export interface ViolationType {
  id: string;
  code: string;
  label: string;
  severity: ViolationSeverity;
  points: number;
}

export interface StudentViolation {
  id: string;
  studentId: string;
  studentName: string;
  classroomName: string;
  violationTypeId: string;
  violationLabel: string;
  severity: ViolationSeverity;
  points: number; // positive for violation, negative for coaching/merit reduction
  date: string;
  chronology: string;
  followUpAction: string;
  recordedBy: string;
  createdAt: string;
}

export interface StudentPortalResponse {
  student: Student;
  classroom: Classroom | null;
  schedules: ScheduleItem[];
  attendanceSummary: {
    hadir: number;
    sakit: number;
    izin: number;
    alfa: number;
    percentage: number;
    recent: AttendanceRecord[];
  };
  grades: GradeRecord[];
  averageScore: number;
  violations: StudentViolation[];
  disciplineSummary: {
    totalPoints: number;
    level: 'AMAN' | 'TEGURAN_WALI' | 'PANGGILAN_ORTU' | 'KONFERENSI_KASUS';
    label: string;
    recommendation: string;
  };
  notifications: PushNotificationRecord[];
}
