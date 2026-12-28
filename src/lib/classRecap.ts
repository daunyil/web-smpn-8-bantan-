import type {
  AttendanceRecord,
  Classroom,
  GradeRecord,
  ScheduleItem,
  Student,
  StudentViolation,
} from '../types/siakad';
import { evaluateStudentDiscipline } from './schoolLogic';

export const DAY_ORDER: readonly ScheduleItem['day'][] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const ID_MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export interface ClassRecapRow {
  student: Student;
  hadir: number;
  sakit: number;
  izin: number;
  alfa: number;
  totalAttendanceDays: number;
  attendancePercent: number | null;
  gradesCount: number;
  averageScore: number | null;
  violationCount: number;
  disciplinePoints: number;
  disciplineLabel: string;
}

export interface ClassRecapSummary {
  classroom: Classroom | null;
  rows: ClassRecapRow[];
  studentCount: number;
  totalAttendanceRecords: number;
  averageAttendancePercent: number | null;
  totalHadir: number;
  totalSakit: number;
  totalIzin: number;
  totalAlfa: number;
  classAverageScore: number | null;
  studentsWithGrades: number;
  totalViolations: number;
  studentsNeedingAttention: number;
}

export interface DayScheduleGroup {
  day: ScheduleItem['day'];
  items: ScheduleItem[];
}

export function extractAvailableMonths(attendance: AttendanceRecord[]): string[] {
  const unique = new Set<string>();
  for (const record of attendance) {
    if (record.date && /^\d{4}-\d{2}/.test(record.date)) {
      unique.add(record.date.slice(0, 7));
    }
  }
  return Array.from(unique).sort((a, b) => b.localeCompare(a));
}

export function extractAvailableSemesters(grades: GradeRecord[]): string[] {
  const unique = new Set<string>();
  for (const grade of grades) {
    const clean = (grade.semester || '').trim();
    if (clean) unique.add(clean);
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b, 'id'));
}

export function formatMonthLabelId(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return monthKey;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = ID_MONTH_NAMES[monthIdx];
  return monthName ? `${monthName} ${year}` : monthKey;
}

export function groupSchedulesByDay(schedules: ScheduleItem[]): DayScheduleGroup[] {
  const byDay = new Map<ScheduleItem['day'], ScheduleItem[]>();
  for (const item of schedules) {
    const list = byDay.get(item.day) || [];
    list.push(item);
    byDay.set(item.day, list);
  }

  return DAY_ORDER.filter((day) => (byDay.get(day)?.length || 0) > 0).map((day) => ({
    day,
    items: (byDay.get(day) || []).slice().sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)),
  }));
}

export function filterGradesBySemester(
  grades: GradeRecord[],
  semester: string
): { grades: GradeRecord[]; averageScore: number | null } {
  const filtered =
    !semester || semester === 'ALL'
      ? grades
      : grades.filter((g) => (g.semester || '').trim() === semester);

  if (filtered.length === 0) {
    return { grades: [], averageScore: null };
  }

  const sum = filtered.reduce((acc, g) => acc + g.finalScore, 0);
  return {
    grades: filtered,
    averageScore: Math.round((sum / filtered.length) * 10) / 10,
  };
}

export function buildClassRecap(params: {
  classroom: Classroom | null;
  students: Student[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  violations: StudentViolation[];
  monthPrefix?: string;
  semester?: string;
}): ClassRecapSummary {
  const {
    classroom,
    students,
    attendance,
    grades,
    violations,
    monthPrefix = 'ALL',
    semester = 'ALL',
  } = params;

  const classStudents = classroom
    ? students
        .filter((s) => s.classroomId === classroom.id)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'id'))
    : [];

  const filteredAttendance =
    !monthPrefix || monthPrefix === 'ALL'
      ? attendance
      : attendance.filter((a) => a.date.startsWith(monthPrefix));

  let totalHadir = 0;
  let totalSakit = 0;
  let totalIzin = 0;
  let totalAlfa = 0;
  let totalViolations = 0;
  let studentsNeedingAttention = 0;
  let studentAvgSum = 0;
  let studentsWithGrades = 0;

  const rows: ClassRecapRow[] = classStudents.map((student) => {
    const stuAtt = filteredAttendance.filter((a) => a.studentId === student.id);
    const hadir = stuAtt.filter((a) => a.status === 'HADIR').length;
    const sakit = stuAtt.filter((a) => a.status === 'SAKIT').length;
    const izin = stuAtt.filter((a) => a.status === 'IZIN').length;
    const alfa = stuAtt.filter((a) => a.status === 'ALFA').length;
    const totalAttendanceDays = stuAtt.length;
    const attendancePercent =
      totalAttendanceDays > 0 ? Math.round((hadir / totalAttendanceDays) * 100) : null;

    totalHadir += hadir;
    totalSakit += sakit;
    totalIzin += izin;
    totalAlfa += alfa;

    const stuGrades = filterGradesBySemester(
      grades.filter((g) => g.studentId === student.id),
      semester
    );
    if (stuGrades.averageScore !== null) {
      studentAvgSum += stuGrades.averageScore;
      studentsWithGrades += 1;
    }

    const stuViolations = violations.filter((v) => v.studentId === student.id);
    const discipline = evaluateStudentDiscipline(stuViolations);
    totalViolations += stuViolations.length;
    if (discipline.totalPoints >= 25) {
      studentsNeedingAttention += 1;
    }

    return {
      student,
      hadir,
      sakit,
      izin,
      alfa,
      totalAttendanceDays,
      attendancePercent,
      gradesCount: stuGrades.grades.length,
      averageScore: stuGrades.averageScore,
      violationCount: stuViolations.length,
      disciplinePoints: discipline.totalPoints,
      disciplineLabel: discipline.label,
    };
  });

  const totalAttendanceRecords = totalHadir + totalSakit + totalIzin + totalAlfa;
  const averageAttendancePercent =
    totalAttendanceRecords > 0 ? Math.round((totalHadir / totalAttendanceRecords) * 100) : null;
  const classAverageScore =
    studentsWithGrades > 0 ? Math.round((studentAvgSum / studentsWithGrades) * 10) / 10 : null;

  return {
    classroom,
    rows,
    studentCount: rows.length,
    totalAttendanceRecords,
    averageAttendancePercent,
    totalHadir,
    totalSakit,
    totalIzin,
    totalAlfa,
    classAverageScore,
    studentsWithGrades,
    totalViolations,
    studentsNeedingAttention,
  };
}
