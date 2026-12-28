import type { SpmbRegistration, SpmbStatus } from '../../../types/spmb';
import type { evaluateSpmbCompleteness } from '../../../lib/schoolLogic';

export interface SpmbWithMeta {
  reg: SpmbRegistration;
  comp: ReturnType<typeof evaluateSpmbCompleteness>;
}

export interface SpmbSummaryStats {
  total: number;
  complete: number;
  incomplete: number;
  pending: number;
  approved: number;
}

export function computeSpmbSummary(items: SpmbWithMeta[]): SpmbSummaryStats {
  let complete = 0;
  let incomplete = 0;
  let pending = 0;
  let approved = 0;
  for (const item of items) {
    if (item.comp.isComplete) complete++;
    else incomplete++;
    if (item.reg.status === 'MENUNGGU_VERIFIKASI') pending++;
    if (item.reg.status === 'DISETUJUI') approved++;
  }
  return {
    total: items.length,
    complete,
    incomplete,
    pending,
    approved,
  };
}

export function getSpmbStatusClass(status: SpmbStatus): string {
  if (status === 'DISETUJUI') return 'text-leaf';
  if (status === 'REVISI_BERKAS') return 'text-crimson';
  return 'text-amber-700';
}

export function formatSpmbStatusLabel(status: SpmbStatus): string {
  return status.replace('_', ' ');
}

export function formatDapodikFullAddress(reg: SpmbRegistration): string {
  return [
    reg.address,
    reg.rt || reg.rw ? `RT ${reg.rt || '—'} / RW ${reg.rw || '—'}` : '',
    reg.village || '',
    reg.district ? `Kec. ${reg.district}` : '',
  ]
    .filter(Boolean)
    .join(', ')
    .concat(reg.postalCode ? ` ${reg.postalCode}` : '');
}

export function joinParentDetails(
  education?: string,
  occupation?: string,
  income?: string
): string {
  return [education, occupation, income].filter(Boolean).join(' · ') || '—';
}

export function formatDocumentSizeKb(sizeBytes: number): number {
  return Math.max(1, Math.round(sizeBytes / 1024));
}
