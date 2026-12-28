import type { ScheduleItem } from '../../../types/siakad';

export const DAY_ORDER: ScheduleItem['day'][] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function getDisciplinePointColor(points: number): string {
  if (points >= 50) return 'text-crimson';
  if (points >= 25) return 'text-amber-700';
  return 'text-leaf';
}
