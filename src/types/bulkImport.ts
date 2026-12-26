export type BulkImportEntity =
  | 'students'
  | 'grades'
  | 'violations'
  | 'schedules'
  | 'teachers'
  | 'finance';

export type BulkImportMode = 'upsert' | 'insert_only';

export type BulkImportRowStatus = 'INSERT' | 'UPDATE' | 'SKIP' | 'ERROR';

export interface BulkImportPreviewRow {
  rowNumber: number;
  status: BulkImportRowStatus;
  primaryLabel: string;
  secondaryLabel: string;
  message: string;
}

export interface BulkImportPreviewResponse {
  entity: BulkImportEntity;
  entityLabel: string;
  mode: BulkImportMode;
  summary: {
    totalRows: number;
    insertCount: number;
    updateCount: number;
    skipCount: number;
    errorCount: number;
    validCount: number;
  };
  rows: BulkImportPreviewRow[];
  truncated: boolean;
}

export interface BulkImportCommitResponse {
  entity: BulkImportEntity;
  entityLabel: string;
  mode: BulkImportMode;
  inserted: number;
  updated: number;
  skipped: number;
  errors: number;
  message: string;
}
