import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  AttendanceRecord,
  Classroom,
  GradeRecord,
  ScheduleItem,
  Student,
  StudentViolation,
} from '../types/siakad';
import {
  buildClassRecap,
  extractAvailableMonths,
  extractAvailableSemesters,
  filterGradesBySemester,
  formatMonthLabelId,
  groupSchedulesByDay,
} from './classRecap';

const sampleClass: Classroom = {
  id: 'cls-9a',
  name: 'IX-A',
  gradeLevel: 'IX',
  homeroomTeacherId: 'tch-1',
  homeroomTeacherName: 'Bapak Budi Santoso, S.Pd.',
  academicYear: '2026/2027',
};

const sampleStudents: Student[] = [
  {
    id: 's-2',
    nisn: '0118001002',
    name: 'Zara Aulia',
    birthDate: '2012-08-10',
    gender: 'P',
    classroomId: 'cls-9a',
    classroomName: 'IX-A',
    parentName: 'Ibu Sari',
    parentPhone: '081200000002',
  },
  {
    id: 's-1',
    nisn: '0118001001',
    name: 'Alif Pratama',
    birthDate: '2012-04-15',
    gender: 'L',
    classroomId: 'cls-9a',
    classroomName: 'IX-A',
    parentName: 'Bapak Ahmad',
    parentPhone: '081200000001',
  },
  {
    id: 's-other',
    nisn: '0128002001',
    name: 'Dimas Kelas Lain',
    birthDate: '2013-05-27',
    gender: 'L',
    classroomId: 'cls-8a',
    classroomName: 'VIII-A',
    parentName: 'Bapak Joko',
    parentPhone: '081200000003',
  },
];

const sampleAttendance: AttendanceRecord[] = [
  { id: 'a1', studentId: 's-1', classroomId: 'cls-9a', date: '2026-11-05', status: 'HADIR', recordedBy: 'Guru' },
  { id: 'a2', studentId: 's-1', classroomId: 'cls-9a', date: '2026-11-06', status: 'SAKIT', recordedBy: 'Guru' },
  { id: 'a3', studentId: 's-1', classroomId: 'cls-9a', date: '2026-12-01', status: 'HADIR', recordedBy: 'Guru' },
  { id: 'a4', studentId: 's-2', classroomId: 'cls-9a', date: '2026-12-01', status: 'ALFA', recordedBy: 'Guru' },
];

const sampleGrades: GradeRecord[] = [
  { id: 'g1', studentId: 's-1', subject: 'Matematika', semester: 'Ganjil 2026/2027', formative: 80, summative: 90, finalScore: 86, predicate: 'B', updatedAt: '2026-12-01T00:00:00Z' },
  { id: 'g2', studentId: 's-1', subject: 'Bahasa Indonesia', semester: 'Genap 2026/2027', formative: 90, summative: 90, finalScore: 90, predicate: 'A', updatedAt: '2026-12-01T00:00:00Z' },
  { id: 'g3', studentId: 's-2', subject: 'Matematika', semester: 'Ganjil 2026/2027', formative: 70, summative: 80, finalScore: 76, predicate: 'C', updatedAt: '2026-12-01T00:00:00Z' },
];

const sampleViolations: StudentViolation[] = [
  {
    id: 'v1',
    studentId: 's-2',
    studentName: 'Zara Aulia',
    classroomName: 'IX-A',
    date: '2026-12-01',
    violationTypeId: 'vt1',
    violationLabel: 'Terlambat berulang',
    severity: 'SEDANG',
    points: 30,
    chronology: 'Terlambat 3 kali',
    followUpAction: 'Pembinaan wali kelas',
    recordedBy: 'Guru BK',
    createdAt: '2026-12-01T00:00:00Z',
  },
];

test('extractAvailableMonths returns sorted unique YYYY-MM descending', () => {
  assert.deepEqual(extractAvailableMonths(sampleAttendance), ['2026-12', '2026-11']);
});

test('formatMonthLabelId renders Indonesian month names', () => {
  assert.equal(formatMonthLabelId('2026-12'), 'Desember 2026');
  assert.equal(formatMonthLabelId('2026-01'), 'Januari 2026');
  assert.equal(formatMonthLabelId('invalid'), 'invalid');
});

test('extractAvailableSemesters returns unique sorted semesters', () => {
  assert.deepEqual(extractAvailableSemesters(sampleGrades), [
    'Ganjil 2026/2027',
    'Genap 2026/2027',
  ]);
});

test('groupSchedulesByDay groups and orders schedules by DAY_ORDER and timeSlot', () => {
  const schedules: ScheduleItem[] = [
    { id: '1', classroomId: 'cls-9a', day: 'Rabu', timeSlot: '09:00 - 10:20', subject: 'IPA', teacherName: 'Bu Rina' },
    { id: '2', classroomId: 'cls-9a', day: 'Senin', timeSlot: '08:30 - 09:50', subject: 'MTK', teacherName: 'Pak Budi' },
    { id: '3', classroomId: 'cls-9a', day: 'Senin', timeSlot: '07:15 - 08:30', subject: 'B. Indo', teacherName: 'Bu Nia' },
  ];
  const grouped = groupSchedulesByDay(schedules);
  assert.deepEqual(
    grouped.map((g) => g.day),
    ['Senin', 'Rabu']
  );
  assert.deepEqual(
    grouped[0].items.map((i) => i.subject),
    ['B. Indo', 'MTK']
  );
});

test('filterGradesBySemester handles ALL and specific semester', () => {
  assert.equal(filterGradesBySemester(sampleGrades.slice(0, 2), 'ALL').averageScore, 88);
  assert.equal(
    filterGradesBySemester(sampleGrades.slice(0, 2), 'Ganjil 2026/2027').averageScore,
    86
  );
  assert.equal(filterGradesBySemester(sampleGrades.slice(0, 2), 'Tidak Ada').averageScore, null);
});

test('buildClassRecap filters by classroom, month, and semester cleanly', () => {
  const recap = buildClassRecap({
    classroom: sampleClass,
    students: sampleStudents,
    attendance: sampleAttendance,
    grades: sampleGrades,
    violations: sampleViolations,
    monthPrefix: '2026-12',
    semester: 'Ganjil 2026/2027',
  });

  assert.equal(recap.studentCount, 2);
  // Sorted alphabetically: Alif Pratama first, Zara Aulia second
  assert.equal(recap.rows[0].student.name, 'Alif Pratama');
  assert.equal(recap.rows[0].hadir, 1);
  assert.equal(recap.rows[0].attendancePercent, 100);
  assert.equal(recap.rows[0].averageScore, 86);
  assert.equal(recap.rows[0].disciplinePoints, 0);

  assert.equal(recap.rows[1].student.name, 'Zara Aulia');
  assert.equal(recap.rows[1].alfa, 1);
  assert.equal(recap.rows[1].attendancePercent, 0);
  assert.equal(recap.rows[1].averageScore, 76);
  assert.equal(recap.rows[1].disciplinePoints, 30);

  assert.equal(recap.averageAttendancePercent, 50);
  assert.equal(recap.classAverageScore, 81);
  assert.equal(recap.studentsNeedingAttention, 1);
  assert.equal(recap.totalViolations, 1);
});

test('buildClassRecap returns null percentages when no records exist', () => {
  const emptyRecap = buildClassRecap({
    classroom: sampleClass,
    students: [sampleStudents[1]],
    attendance: [],
    grades: [],
    violations: [],
  });
  assert.equal(emptyRecap.rows[0].attendancePercent, null);
  assert.equal(emptyRecap.rows[0].averageScore, null);
  assert.equal(emptyRecap.averageAttendancePercent, null);
  assert.equal(emptyRecap.classAverageScore, null);
});
