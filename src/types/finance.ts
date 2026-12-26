export type FinanceType = 'PEMASUKAN' | 'PENGELUARAN';
export type PushSegment = 'SEMUA' | 'ORANG_TUA' | 'GURU' | 'OSIS' | 'KELAS_VII' | 'KELAS_VIII' | 'KELAS_IX';

export interface FinanceTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  quarter: 'TW 1' | 'TW 2' | 'TW 3' | 'TW 4';
  fiscalYear: number;
  type: FinanceType;
  category: string;
  description: string;
  amount: number;
  receiptCode?: string; // internal only, stripped in public summary
  createdBy: string;
  createdAt: string;
}

export interface PushNotificationRecord {
  id: string;
  title: string;
  message: string;
  segment: PushSegment;
  triggerType: 'MANUAL' | 'AUTO_VIOLATION' | 'AUTO_ATTENDANCE' | 'AUTO_SPMB' | 'AUTO_MADING';
  targetStudentId?: string;
  sentBy: string;
  sentAt: string;
  deliveredCount: number;
}

export interface PushSubscriptionRecord {
  id: string;
  deviceLabel: string;
  segment: PushSegment;
  studentNisn?: string;
  subscribedAt: string;
}

export interface PublicFinanceSummary {
  fiscalYear: number;
  totalIncome: number;
  totalExpense: number;
  currentBalance: number;
  byQuarter: {
    quarter: string;
    pemasukan: number;
    pengeluaran: number;
  }[];
  byCategory: {
    category: string;
    pemasukan: number;
    pengeluaran: number;
  }[];
  recentPublicEntries: {
    id: string;
    date: string;
    quarter: string;
    type: FinanceType;
    category: string;
    description: string;
    amount: number;
  }[];
}
