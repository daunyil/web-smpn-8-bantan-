import type { StaffRole } from '../types/staff';

export type MobileNavTabId =
  | 'overview'
  | 'siakad'
  | 'discipline'
  | 'spmb'
  | 'complaints'
  | 'mading'
  | 'finance';

export type MobileNavItemId = MobileNavTabId | 'menu';

export interface MobileNavBadges {
  madingPending?: number;
  spmbPending?: number;
  complaintsOpen?: number;
}

export interface MobileBottomNavItem {
  id: MobileNavItemId;
  label: string;
  badge?: number;
}

function canAccessRole(roles: readonly StaffRole[], allowed: readonly StaffRole[]): boolean {
  return roles.includes('SUPER_ADMIN') || allowed.some((r) => roles.includes(r));
}

function normalizeBadge(count?: number): number | undefined {
  if (!count || count <= 0) return undefined;
  return count;
}

/**
 * Pure RBAC-aware selector for the fixed mobile bottom navigation bar.
 * Always keeps at most 4 primary task tabs plus the 5th "Menu" slot
 * so thumbs can reach daily tasks quickly while keeping the full drawer accessible.
 */
export function buildMobileBottomNavItems(
  roles: readonly StaffRole[],
  badges: MobileNavBadges = {}
): MobileBottomNavItem[] {
  const isOsisOnly = roles.length === 1 && roles[0] === 'OSIS';
  const items: MobileBottomNavItem[] = [];

  if (!isOsisOnly && roles.length > 0) {
    items.push({ id: 'overview', label: 'Ringkas' });
  }

  const candidateTabs: Array<{
    id: MobileNavTabId;
    label: string;
    allowed: readonly StaffRole[];
    badge?: number;
  }> = [];

  const isBkOnly =
    roles.length > 0 &&
    roles.includes('GURU_BK') &&
    !canAccessRole(roles, ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']);

  const isBendaharaOnly =
    roles.length > 0 &&
    roles.includes('BENDAHARA') &&
    !canAccessRole(roles, ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']);

  if (isBendaharaOnly) {
    candidateTabs.push({
      id: 'finance',
      label: 'Keuangan',
      allowed: ['BENDAHARA'],
    });
  } else if (isBkOnly) {
    candidateTabs.push(
      {
        id: 'complaints',
        label: 'Aduan',
        allowed: ['GURU_BK'],
        badge: normalizeBadge(badges.complaintsOpen),
      },
      {
        id: 'discipline',
        label: 'Poin BK',
        allowed: ['GURU_BK'],
      },
      {
        id: 'siakad',
        label: 'SIAKAD',
        allowed: ['GURU_BK'],
      }
    );
  } else {
    candidateTabs.push(
      {
        id: 'mading',
        label: 'Mading',
        allowed: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'OSIS'],
        badge: normalizeBadge(badges.madingPending),
      },
      {
        id: 'spmb',
        label: 'SPMB',
        allowed: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU'],
        badge: normalizeBadge(badges.spmbPending),
      },
      {
        id: 'complaints',
        label: 'Aduan',
        allowed: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK'],
        badge: normalizeBadge(badges.complaintsOpen),
      },
      {
        id: 'finance',
        label: 'Keuangan',
        allowed: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'BENDAHARA'],
      }
    );
  }

  for (const tab of candidateTabs) {
    if (items.length >= 4) break;
    if (canAccessRole(roles, tab.allowed)) {
      items.push({
        id: tab.id,
        label: tab.label,
        ...(tab.badge ? { badge: tab.badge } : {}),
      });
    }
  }

  items.push({ id: 'menu', label: 'Menu' });
  return items;
}
