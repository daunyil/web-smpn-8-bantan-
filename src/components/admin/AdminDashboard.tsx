import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BellRing,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Search,
  Settings,
  ShieldAlert,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  Announcement,
  AttendanceRecord,
  AuditLog,
  Classroom,
  CmsRevision,
  CmsSubTab,
  FinanceTransaction,
  GalleryItem,
  GradeRecord,
  MadingArticle,
  PublicFinanceSummary,
  PushNotificationRecord,
  ScheduleItem,
  SchoolComplaint,
  SchoolEvent,
  SiteSettings,
  SpmbRegistration,
  StaffRole,
  StaffUserPublic,
  Student,
  StudentViolation,
  Teacher,
  ViolationType,
} from '../../types';
import { apiRequest } from '../../lib/api';
import { formatRupiah } from '../../lib/schoolLogic';
import type { AdminQuickSearchItem } from '../../lib/cmsStudio';
import type { AuthUserSession } from './AdminAuthGate';
import { AdminCmsAndDirectory } from './AdminCmsAndDirectory';
import { AdminSpmbAndMading } from './AdminSpmbAndMading';
import { AdminSiakadAndDiscipline } from './AdminSiakadAndDiscipline';
import { AdminFinancePushUsers } from './AdminFinancePushUsers';
import { AdminComplaintsPanel } from './AdminComplaintsPanel';
import { AdminCommandPalette } from './AdminCommandPalette';

type AdminTab =
  | 'overview'
  | 'cms'
  | 'spmb'
  | 'complaints'
  | 'teachers'
  | 'mading'
  | 'discipline'
  | 'siakad'
  | 'finance'
  | 'push'
  | 'users';

interface AdminBootstrapResponse {
  user: AuthUserSession['user'];
  kpis: {
    studentsCount: number;
    siakadStudentsCount: number;
    teachersCount: number;
    attendancePercent: number;
    latestAttDate: string;
    spmbTotal: number;
    spmbPending: number;
    madingPending: number;
    violationsCount: number;
    financeBalance: number;
    pushSubscribers: number;
    complaintsOpen: number;
  };
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  teachers: Teacher[];
  gallery: GalleryItem[];
  mading: MadingArticle[];
  spmbRegistrations: SpmbRegistration[];
  complaints: SchoolComplaint[];
  classrooms: Classroom[];
  students: Student[];
  schedules: ScheduleItem[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  violationTypes: ViolationType[];
  studentViolations: StudentViolation[];
  financeSummary: PublicFinanceSummary;
  financeTransactions: FinanceTransaction[];
  auditLogs: AuditLog[];
  pushNotifications: PushNotificationRecord[];
  staffUsers: StaffUserPublic[];
  cmsRevisions?: CmsRevision[];
}

interface AdminDashboardProps {
  session: AuthUserSession;
  onLogout: () => void;
  onPublicDataChanged: () => Promise<void>;
  onBackHome: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  session,
  onLogout,
  onPublicDataChanged,
  onBackHome,
}) => {
  const roles = session.user.roles;
  const isOsisOnly = roles.length === 1 && roles[0] === 'OSIS';
  const [activeTab, setActiveTab] = useState<AdminTab>(isOsisOnly ? 'mading' : 'overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState<AdminBootstrapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commandOpen, setCommandOpen] = useState(false);
  const [cmsDirty, setCmsDirty] = useState(false);
  const [requestedCmsTab, setRequestedCmsTab] = useState<{ tab: CmsSubTab; seq: number } | null>(null);
  const [cmsPreviewSignal, setCmsPreviewSignal] = useState(0);
  const [pendingNav, setPendingNav] = useState<(() => void) | null>(null);

  const fetchAdminData = useCallback(async () => {
    try {
      const res = await apiRequest<AdminBootstrapResponse>('/api/admin/bootstrap', {
        token: session.token,
      });
      setData(res);
      setError('');
    } catch {
      setError('Gagal memuat data Dashboard Admin.');
    } finally {
      setLoading(false);
    }
  }, [session.token]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateWithGuard = useCallback(
    (action: () => void, leavingCms = true) => {
      if (activeTab === 'cms' && cmsDirty && leavingCms) {
        setPendingNav(() => action);
        return;
      }
      action();
    },
    [activeTab, cmsDirty]
  );

  const handleSelectTab = (nextTab: AdminTab) => {
    navigateWithGuard(() => {
      setActiveTab(nextTab);
      setSidebarOpen(false);
    }, nextTab !== 'cms');
  };

  const handleCommandSelect = useCallback(
    (item: AdminQuickSearchItem) => {
      if (item.action.type === 'public_home') {
        navigateWithGuard(() => onBackHome(), true);
        return;
      }
      if (item.action.type === 'cms_preview') {
        setActiveTab('cms');
        setCmsPreviewSignal((n) => n + 1);
        return;
      }
      const nextTab = item.action.tab as AdminTab;
      const nextCmsSub = item.action.cmsTab;
      navigateWithGuard(() => {
        setActiveTab(nextTab);
        if (nextTab === 'cms' && nextCmsSub) {
          setRequestedCmsTab((prev) => ({ tab: nextCmsSub, seq: (prev?.seq || 0) + 1 }));
        }
        setSidebarOpen(false);
      }, nextTab !== 'cms');
    },
    [navigateWithGuard, onBackHome]
  );

  const handleRefreshAll = async () => {
    await fetchAdminData();
    await onPublicDataChanged();
  };

  const canAccess = (allowed: StaffRole[]) =>
    roles.includes('SUPER_ADMIN') || allowed.some((r) => roles.includes(r));

  const allNavItems: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
    badge?: number;
  }[] = [
    {
      id: 'overview',
      label: 'Ringkasan Eksekutif',
      icon: <LayoutDashboard className="w-4 h-4" />,
      visible: !isOsisOnly,
    },
    {
      id: 'cms',
      label: 'CMS & Tampilan',
      icon: <Settings className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH']),
    },
    {
      id: 'spmb',
      label: 'Verifikasi SPMB',
      icon: <ClipboardCheck className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']),
      badge: data?.kpis.spmbPending,
    },
    {
      id: 'complaints',
      label: 'Pengaduan',
      icon: <MessageSquareWarning className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']),
      badge: data?.kpis.complaintsOpen,
    },
    {
      id: 'teachers',
      label: 'Direktori Guru & Staf',
      icon: <Users className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH']),
    },
    {
      id: 'mading',
      label: 'Mading OSIS & Gate',
      icon: <FileText className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'OSIS']),
      badge: data?.kpis.madingPending,
    },
    {
      id: 'discipline',
      label: 'Poin Pelanggaran',
      icon: <ShieldAlert className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'GURU_BK', 'ADMIN_GURU', 'KEPALA_SEKOLAH']),
    },
    {
      id: 'siakad',
      label: 'SIAKAD Siswa',
      icon: <GraduationCap className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'ADMIN_GURU', 'GURU_BK', 'KEPALA_SEKOLAH']),
    },
    {
      id: 'finance',
      label: 'Laporan Keuangan',
      icon: <Wallet className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'BENDAHARA', 'KEPALA_SEKOLAH']),
    },
    {
      id: 'push',
      label: 'Notifikasi Push',
      icon: <BellRing className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']),
    },
    {
      id: 'users',
      label: 'Pengguna & RBAC',
      icon: <UserCog className="w-4 h-4" />,
      visible: canAccess(['SUPER_ADMIN']),
    },
  ];
  const navItems = allNavItems.filter((item) => item.visible);

  const activeNavLabel = navItems.find((i) => i.id === activeTab)?.label || 'Ringkasan';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-ocean text-white shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        <div className="h-18 px-5 flex items-center gap-3 border-b border-white/10">
          <span className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/image_1eeadee5.png"
              alt="Logo SMPN 8 Bantan"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <div className="font-heading font-extrabold text-sm truncate">SMPN 8 Bantan</div>
            <div className="text-[11px] text-blue-200 truncate">Admin Terpadu</div>
          </div>
        </div>

        <nav aria-label="Navigasi Dashboard Admin" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === item.id
                  ? 'bg-bantan text-white'
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-crimson text-white tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="text-xs font-semibold text-white truncate">{session.user.displayName}</div>
          <div className="text-[11px] text-blue-200 truncate">{session.user.roles.join(' · ')}</div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigateWithGuard(onBackHome, true)}
              className="flex-1 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              Lihat Web
            </button>
            <button
              type="button"
              onClick={() => navigateWithGuard(onLogout, true)}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-crimson/80 hover:bg-crimson text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-50 bg-ocean/70 lg:hidden flex"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] bg-ocean text-white flex flex-col h-full"
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <span className="font-heading font-bold text-sm">Menu Dashboard Admin</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Tutup menu admin"
                className="p-2 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold ${
                    activeTab === item.id ? 'bg-bantan text-white' : 'text-blue-100 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-crimson text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-white/10 flex gap-2">
              <button
                type="button"
                onClick={onBackHome}
                className="flex-1 py-2 rounded-lg bg-white/10 text-xs font-semibold"
              >
                Lihat Web
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="px-4 py-2 rounded-lg bg-crimson text-xs font-semibold"
              >
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Contextual Header */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu dashboard"
              className="lg:hidden p-2 rounded-lg bg-slate-100 text-ocean cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-heading font-bold text-ocean truncate">
              Dashboard Admin / <span className="text-bantan">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Cari cepat dan pintasan admin (Ctrl+K)"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-600 text-xs font-medium cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Cari cepat...</span>
              <kbd className="hidden md:inline font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-500">
                Ctrl+K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => navigateWithGuard(onBackHome, true)}
              className="px-3 sm:px-3.5 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <span className="sm:hidden">Web</span>
              <span className="hidden sm:inline">Buka Portal Publik</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Memuat ekosistem data SMPN 8 Bantan...
            </div>
          ) : error || !data ? (
            <div className="rounded-xl bg-red-50 border border-red-200 p-6 text-sm text-crimson">
              {error || 'Data dashboard tidak tersedia.'}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Real-Time KPI Cards */}
                  <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Siswa Aktif</div>
                      <div className="font-mono text-2xl font-bold text-ocean mt-1 tabular-nums">
                        {data.kpis.studentsCount}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {data.kpis.teachersCount} Guru & Staf
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Kehadiran Terkini</div>
                      <div className="font-mono text-2xl font-bold text-leaf mt-1 tabular-nums">
                        {data.kpis.attendancePercent}%
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                        {data.kpis.latestAttDate}
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Pendaftar SPMB</div>
                      <div className="font-mono text-2xl font-bold text-bantan mt-1 tabular-nums">
                        {data.kpis.spmbTotal}
                      </div>
                      <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
                        {data.kpis.spmbPending} Menunggu verifikasi
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Gate Mading OSIS</div>
                      <div
                        className={`font-mono text-2xl font-bold mt-1 tabular-nums ${
                          data.kpis.madingPending > 0 ? 'text-crimson' : 'text-leaf'
                        }`}
                      >
                        {data.kpis.madingPending}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Antrean kurasi guru</div>
                    </div>

                    <div className="col-span-2 lg:col-span-1 rounded-xl bg-white border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Saldo Kas Sekolah</div>
                      <div className="font-mono text-lg font-bold text-ocean mt-1 tabular-nums">
                        {formatRupiah(data.kpis.financeBalance)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {data.kpis.pushSubscribers} Pelanggan Push
                      </div>
                    </div>
                  </section>

                  {/* Quick Actions */}
                  <section className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                    <h2 className="font-heading font-bold text-sm text-ocean">Pintasan Cepat</h2>
                    <div className="flex flex-wrap gap-2.5">
                      {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']) && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('push')}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer"
                        >
                          <BellRing className="w-4 h-4" />
                          <span>Kirim Notifikasi Push</span>
                        </button>
                      )}
                      {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'OSIS']) && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('mading')}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ocean hover:bg-bantan text-white text-xs font-bold cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>Kurasi Mading OSIS ({data.kpis.madingPending})</span>
                        </button>
                      )}
                      {canAccess(['SUPER_ADMIN', 'GURU_BK', 'ADMIN_GURU']) && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('discipline')}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer"
                        >
                          <ShieldAlert className="w-4 h-4" />
                          <span>Catat Poin Siswa</span>
                        </button>
                      )}
                      {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']) && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('complaints')}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer"
                        >
                          <MessageSquareWarning className="w-4 h-4" />
                          <span>Tindak Lanjuti Pengaduan ({data.kpis.complaintsOpen})</span>
                        </button>
                      )}
                      {canAccess(['SUPER_ADMIN', 'BENDAHARA', 'KEPALA_SEKOLAH']) && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('finance')}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer"
                        >
                          <Wallet className="w-4 h-4" />
                          <span>Input Transaksi BOS</span>
                        </button>
                      )}
                    </div>
                  </section>

                  {/* Charts + Recent Audit Trail */}
                  <section className="grid lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                      <h2 className="font-heading font-bold text-base text-ocean">
                        Realisasi Anggaran Sekolah ({data.financeSummary.fiscalYear})
                      </h2>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.financeSummary.byQuarter}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="quarter" tick={{ fontSize: 12 }} />
                            <YAxis
                              tickFormatter={(v) => `${Math.round(Number(v) / 1_000_000)}jt`}
                              tick={{ fontSize: 12 }}
                            />
                            <Tooltip formatter={(value) => formatRupiah(Number(value))} />
                            <Bar dataKey="pemasukan" name="Pemasukan" fill="#15803D" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#165BD8" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                      <h2 className="font-heading font-bold text-base text-ocean">
                        Aktivitas & Audit Log Terbaru
                      </h2>
                      <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto text-xs">
                        {data.auditLogs.slice(0, 8).map((log) => (
                          <div key={log.id} className="py-2.5 space-y-0.5">
                            <div className="font-semibold text-ocean">
                              {log.module} · {log.actorName}
                            </div>
                            <div className="text-slate-600">{log.detail}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {(activeTab === 'cms' || activeTab === 'teachers') && (
                <AdminCmsAndDirectory
                  mode={activeTab}
                  token={session.token}
                  userId={session.user.id}
                  settings={data.settings}
                  announcements={data.announcements}
                  events={data.events || []}
                  gallery={data.gallery}
                  teachers={data.teachers}
                  mading={data.mading}
                  classrooms={data.classrooms}
                  financeSummary={data.financeSummary}
                  pushNotifications={data.pushNotifications}
                  studentsCount={data.kpis.studentsCount}
                  cmsRevisions={data.cmsRevisions || []}
                  requestedSubTab={requestedCmsTab}
                  previewSignal={cmsPreviewSignal}
                  onDirtyChange={setCmsDirty}
                  onRefresh={handleRefreshAll}
                />
              )}

              {(activeTab === 'spmb' || activeTab === 'mading') && (
                <AdminSpmbAndMading
                  mode={activeTab}
                  token={session.token}
                  userRoles={session.user.roles}
                  settings={data.settings}
                  spmbRegistrations={data.spmbRegistrations}
                  madingArticles={data.mading}
                  onRefresh={handleRefreshAll}
                />
              )}

              {activeTab === 'complaints' && (
                <AdminComplaintsPanel
                  token={session.token}
                  userRoles={session.user.roles}
                  complaints={data.complaints || []}
                  onRefresh={handleRefreshAll}
                />
              )}

              {(activeTab === 'siakad' || activeTab === 'discipline') && (
                <AdminSiakadAndDiscipline
                  mode={activeTab}
                  token={session.token}
                  classrooms={data.classrooms}
                  students={data.students}
                  schedules={data.schedules}
                  grades={data.grades}
                  violationTypes={data.violationTypes}
                  studentViolations={data.studentViolations}
                  onRefresh={handleRefreshAll}
                />
              )}

              {(activeTab === 'finance' || activeTab === 'push' || activeTab === 'users') && (
                <AdminFinancePushUsers
                  mode={activeTab}
                  token={session.token}
                  financeSummary={data.financeSummary}
                  financeTransactions={data.financeTransactions}
                  auditLogs={data.auditLogs}
                  pushNotifications={data.pushNotifications}
                  staffUsers={data.staffUsers}
                  onRefresh={handleRefreshAll}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Global Command Palette (Ctrl+K) */}
      {data && (
        <AdminCommandPalette
          open={commandOpen}
          roles={session.user.roles}
          announcements={data.announcements}
          events={data.events || []}
          teachers={data.teachers}
          students={data.students}
          spmbRegistrations={data.spmbRegistrations}
          complaints={data.complaints || []}
          onClose={() => setCommandOpen(false)}
          onSelect={handleCommandSelect}
        />
      )}

      {/* Unsaved CMS Changes Guard Modal */}
      {pendingNav &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi Perubahan Belum Disimpan"
            onClick={() => setPendingNav(null)}
            className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full rounded-2xl bg-white p-6 space-y-4 shadow-2xl"
            >
              <h3 className="font-heading font-bold text-base text-ocean">
                Ada Perubahan CMS Belum Disimpan
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Draf Anda sudah dicadangkan sementara di perangkat ini, namun belum ditayangkan ke portal publik. Tetap pindah halaman sekarang?
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingNav(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-ocean text-xs font-semibold cursor-pointer"
                >
                  Tetap di CMS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const go = pendingNav;
                    setPendingNav(null);
                    setCmsDirty(false);
                    go();
                  }}
                  className="px-4 py-2 rounded-lg bg-crimson hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                >
                  Pindah Halaman
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
