import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CheckCircle2,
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
  Sparkles,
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
import { apiRequest, ApiError } from '../../lib/api';
import { formatRupiah } from '../../lib/schoolLogic';
import { buildMobileBottomNavItems } from '../../lib/adminMobileNav';
import type { AdminQuickSearchItem } from '../../lib/cmsStudio';
import type { AuthUserSession } from './AdminAuthGate';
import { AdminCmsAndDirectory } from './AdminCmsAndDirectory';
import { AdminSpmbAndMading } from './AdminSpmbAndMading';
import { AdminSiakadAndDiscipline } from './AdminSiakadAndDiscipline';
import { AdminFinancePushUsers } from './AdminFinancePushUsers';
import { AdminComplaintsPanel } from './AdminComplaintsPanel';
import { AdminCommandPalette } from './AdminCommandPalette';
import { AdminMobileBottomNav } from './AdminMobileBottomNav';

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
  const [openTemplateSignal, setOpenTemplateSignal] = useState(0);
  const [approvingMadingId, setApprovingMadingId] = useState<string | null>(null);
  const [overviewFeedback, setOverviewFeedback] = useState<{ msg: string; isErr?: boolean } | null>(
    null
  );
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

  const handleOpenTemplateShortcut = () => {
    navigateWithGuard(() => {
      setActiveTab('cms');
      setRequestedCmsTab((prev) => ({ tab: 'pengumuman', seq: (prev?.seq || 0) + 1 }));
      setOpenTemplateSignal((n) => n + 1);
      setSidebarOpen(false);
    }, false);
  };

  const handleQuickApproveMading = async (article: MadingArticle) => {
    setApprovingMadingId(article.id);
    setOverviewFeedback(null);
    try {
      await apiRequest(`/api/admin/mading/${article.id}/transition`, {
        method: 'POST',
        token: session.token,
        body: { targetStatus: 'PUBLISHED' },
      });
      await handleRefreshAll();
      setOverviewFeedback({
        msg: `Artikel "${article.title}" berhasil disetujui dan langsung tayang di Mading OSIS.`,
      });
    } catch (err) {
      setOverviewFeedback({
        msg: err instanceof ApiError ? err.message : 'Gagal menyetujui artikel mading.',
        isErr: true,
      });
    } finally {
      setApprovingMadingId(null);
    }
  };

  const canAccess = (allowed: StaffRole[]) =>
    roles.includes('SUPER_ADMIN') || allowed.some((r) => roles.includes(r));

  type NavItem = {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
    badge?: number;
  };

  const navGroupDefs: { label: string; items: NavItem[] }[] = [
    {
      label: 'Utama',
      items: [
        {
          id: 'overview',
          label: 'Ringkasan Eksekutif',
          icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
          visible: !isOsisOnly,
        },
      ],
    },
    {
      label: 'Akademik & Kesiswaan',
      items: [
        {
          id: 'siakad',
          label: 'SIAKAD Siswa',
          icon: <GraduationCap className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'ADMIN_GURU', 'GURU_BK', 'KEPALA_SEKOLAH']),
        },
        {
          id: 'discipline',
          label: 'Poin Pelanggaran',
          icon: <ShieldAlert className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'GURU_BK', 'ADMIN_GURU', 'KEPALA_SEKOLAH']),
        },
        {
          id: 'spmb',
          label: 'Verifikasi SPMB',
          icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']),
          badge: data?.kpis.spmbPending,
        },
        {
          id: 'complaints',
          label: 'Pengaduan',
          icon: <MessageSquareWarning className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']),
          badge: data?.kpis.complaintsOpen,
        },
        {
          id: 'mading',
          label: 'Mading OSIS & Gate',
          icon: <FileText className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'OSIS']),
          badge: data?.kpis.madingPending,
        },
      ],
    },
    {
      label: 'Sekolah & Sistem',
      items: [
        {
          id: 'cms',
          label: 'CMS & Tampilan',
          icon: <Settings className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH']),
        },
        {
          id: 'teachers',
          label: 'Direktori Guru & Staf',
          icon: <Users className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH']),
        },
        {
          id: 'finance',
          label: 'Laporan Keuangan',
          icon: <Wallet className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'BENDAHARA', 'KEPALA_SEKOLAH']),
        },
        {
          id: 'push',
          label: 'Notifikasi Push',
          icon: <BellRing className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']),
        },
        {
          id: 'users',
          label: 'Pengguna & RBAC',
          icon: <UserCog className="w-4 h-4 shrink-0" />,
          visible: canAccess(['SUPER_ADMIN']),
        },
      ],
    },
  ];

  const navGroups = navGroupDefs
    .map((group) => ({
      label: group.label,
      items: group.items.filter((item) => item.visible),
    }))
    .filter((group) => group.items.length > 0);

  const navItems = navGroups.flatMap((g) => g.items);
  const activeNavLabel = navItems.find((i) => i.id === activeTab)?.label || 'Ringkasan';

  const mobileBottomItems = buildMobileBottomNavItems(roles, {
    madingPending: data?.kpis.madingPending,
    spmbPending: data?.kpis.spmbPending,
    complaintsOpen: data?.kpis.complaintsOpen,
  });

  const renderGroupedNav = () =>
    navGroups.map((group, groupIdx) => (
      <div key={group.label} className={groupIdx > 0 ? 'pt-3 mt-2 border-t border-white/[0.08]' : ''}>
        <div className="px-3.5 pb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-blue-200/70">
          {group.label}
        </div>
        <div className="space-y-0.5">
          {group.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === item.id
                  ? 'bg-white/15 text-white ring-1 ring-white/15 shadow-xs'
                  : 'text-blue-100/85 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-crimson/90 text-white tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    ));

  return (
    <div className="min-h-screen bg-[#F3F6FA] flex">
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

        <nav aria-label="Navigasi Dashboard Admin" className="flex-1 p-3 overflow-y-auto">
          {renderGroupedNav()}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          <div>
            <div className="text-xs font-semibold text-white truncate">{session.user.displayName}</div>
            <div className="text-[11px] text-blue-200/80 truncate">{session.user.roles.join(' · ')}</div>
          </div>
          <button
            type="button"
            onClick={() => navigateWithGuard(onLogout, true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-crimson/85 hover:bg-crimson text-xs font-semibold cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-50 bg-ocean/70 lg:hidden flex no-print"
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
            <nav aria-label="Navigasi Dashboard Admin Mobile" className="flex-1 p-3 overflow-y-auto">
              {renderGroupedNav()}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2.5">
              <div>
                <div className="text-xs font-semibold text-white truncate">{session.user.displayName}</div>
                <div className="text-[11px] text-blue-200/80 truncate">{session.user.roles.join(' · ')}</div>
              </div>
              <button
                type="button"
                onClick={() => navigateWithGuard(onLogout, true)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-crimson/85 hover:bg-crimson text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 print:pl-0 flex flex-col min-w-0">
        {/* Top Contextual Header */}
        <header className="sticky top-0 z-20 h-14 bg-[#FAFBFD]/92 backdrop-blur-md shadow-sm shadow-ocean/[0.04] border-b border-ocean/[0.06] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu dashboard"
              className="lg:hidden p-1.5 rounded-lg bg-[#E9EFF6] text-ocean cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-heading font-bold text-ocean truncate">
              Dashboard Admin / <span className="text-bantan">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Cari cepat dan pintasan admin (Ctrl+K)"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#E9EFF6]/80 hover:bg-[#E9EFF6] text-slate-600 text-xs font-medium cursor-pointer transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Cari cepat...</span>
              <kbd className="hidden md:inline font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAFBFD] text-slate-500 ring-1 ring-ocean/[0.08]">
                Ctrl+K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => navigateWithGuard(onBackHome, true)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="sm:hidden">Web</span>
              <span className="hidden sm:inline">Buka Portal Publik</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-5 sm:pb-24 lg:p-6 lg:pb-6 max-w-7xl w-full mx-auto space-y-5 print:p-0 print:pb-0 print:max-w-none print:space-y-0">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Memuat ekosistem data SMPN 8 Bantan...
            </div>
          ) : error || !data ? (
            <div className="rounded-xl bg-red-50/80 ring-1 ring-crimson/15 p-5 text-sm text-crimson">
              {error || 'Data dashboard tidak tersedia.'}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  {/* Mobile-First 2x2 Thumb Quick Actions */}
                  <section
                    aria-label="Aksi cepat HP"
                    className="lg:hidden grid grid-cols-2 gap-2.5"
                  >
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH']) && (
                      <button
                        type="button"
                        onClick={handleOpenTemplateShortcut}
                        className="min-h-[56px] rounded-xl bg-ocean text-white px-3.5 py-2.5 text-left flex items-center gap-2.5 active:scale-[0.99] transition-transform cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-gold shrink-0" />
                        <div className="min-w-0">
                          <div className="font-heading font-bold text-xs leading-tight">
                            Template Surat
                          </div>
                          <div className="text-[11px] text-blue-100 leading-tight mt-0.5">
                            Buat cepat
                          </div>
                        </div>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'OSIS']) && (
                      <button
                        type="button"
                        onClick={() => handleSelectTab('mading')}
                        className="min-h-[56px] rounded-xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] px-3.5 py-2.5 text-left flex items-center gap-2.5 active:bg-[#E9EFF6]/60 cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-bantan shrink-0" />
                        <div className="min-w-0">
                          <div className="font-heading font-bold text-xs text-ocean leading-tight">
                            Mading OSIS
                          </div>
                          <div
                            className={`text-[11px] leading-tight mt-0.5 tabular-nums ${
                              data.kpis.madingPending > 0
                                ? 'text-crimson font-semibold'
                                : 'text-slate-500'
                            }`}
                          >
                            {data.kpis.madingPending > 0
                              ? `${data.kpis.madingPending} menunggu`
                              : 'Antrean bersih'}
                          </div>
                        </div>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']) && (
                      <button
                        type="button"
                        onClick={() => handleSelectTab('spmb')}
                        className="min-h-[56px] rounded-xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] px-3.5 py-2.5 text-left flex items-center gap-2.5 active:bg-[#E9EFF6]/60 cursor-pointer"
                      >
                        <ClipboardCheck className="w-4 h-4 text-bantan shrink-0" />
                        <div className="min-w-0">
                          <div className="font-heading font-bold text-xs text-ocean leading-tight">
                            Verifikasi SPMB
                          </div>
                          <div
                            className={`text-[11px] leading-tight mt-0.5 tabular-nums ${
                              data.kpis.spmbPending > 0
                                ? 'text-amber-700 font-semibold'
                                : 'text-slate-500'
                            }`}
                          >
                            {data.kpis.spmbPending} tunggu
                          </div>
                        </div>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']) && (
                      <button
                        type="button"
                        onClick={() => handleSelectTab('complaints')}
                        className="min-h-[56px] rounded-xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] px-3.5 py-2.5 text-left flex items-center gap-2.5 active:bg-[#E9EFF6]/60 cursor-pointer"
                      >
                        <MessageSquareWarning className="w-4 h-4 text-bantan shrink-0" />
                        <div className="min-w-0">
                          <div className="font-heading font-bold text-xs text-ocean leading-tight">
                            Balas Aduan
                          </div>
                          <div
                            className={`text-[11px] leading-tight mt-0.5 tabular-nums ${
                              data.kpis.complaintsOpen > 0
                                ? 'text-crimson font-semibold'
                                : 'text-slate-500'
                            }`}
                          >
                            {data.kpis.complaintsOpen} tiket baru
                          </div>
                        </div>
                      </button>
                    )}
                  </section>

                  {/* Compact Inline Stat Strip */}
                  <section
                    aria-label="Ringkasan statistik utama"
                    className="rounded-xl bg-[#FAFBFD] px-4 py-3 shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5"
                  >
                    <div className="min-w-[110px]">
                      <div className="text-[11px] font-medium text-slate-500">Siswa Aktif</div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="font-mono text-lg font-bold text-ocean tabular-nums">
                          {data.kpis.studentsCount}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {data.kpis.teachersCount} guru
                        </span>
                      </div>
                    </div>

                    <div className="min-w-[110px]">
                      <div className="text-[11px] font-medium text-slate-500">Kehadiran</div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="font-mono text-lg font-bold text-leaf tabular-nums">
                          {data.kpis.attendancePercent}%
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {data.kpis.latestAttDate}
                        </span>
                      </div>
                    </div>

                    <div className="min-w-[115px]">
                      <div className="text-[11px] font-medium text-slate-500">Pendaftar SPMB</div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="font-mono text-lg font-bold text-bantan tabular-nums">
                          {data.kpis.spmbTotal}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            data.kpis.spmbPending > 0 ? 'text-amber-700' : 'text-slate-500'
                          }`}
                        >
                          {data.kpis.spmbPending} tunggu
                        </span>
                      </div>
                    </div>

                    <div className="min-w-[110px]">
                      <div className="text-[11px] font-medium text-slate-500">Gate Mading</div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span
                          className={`font-mono text-lg font-bold tabular-nums ${
                            data.kpis.madingPending > 0 ? 'text-crimson' : 'text-leaf'
                          }`}
                        >
                          {data.kpis.madingPending}
                        </span>
                        <span
                          className={`text-[11px] ${
                            data.kpis.madingPending > 0
                              ? 'text-crimson font-semibold'
                              : 'text-slate-500'
                          }`}
                        >
                          {data.kpis.madingPending > 0 ? 'antre kurasi' : 'bersih'}
                        </span>
                      </div>
                    </div>

                    <div className="min-w-[150px]">
                      <div className="text-[11px] font-medium text-slate-500">Saldo Kas Sekolah</div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="font-mono text-base font-bold text-ocean tabular-nums">
                          {formatRupiah(data.kpis.financeBalance)}
                        </span>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {data.kpis.pushSubscribers} push
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Quick Actions */}
                  <section className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] px-4 py-3.5 flex flex-wrap items-center gap-2.5">
                    <h2 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500 mr-1">
                      Pintasan Cepat
                    </h2>
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH']) && (
                      <button
                        type="button"
                        onClick={handleOpenTemplateShortcut}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E9EFF6] hover:bg-blue-100 text-ocean ring-1 ring-ocean/[0.08] text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-bantan" />
                        <span>Template Surat</span>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']) && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('push')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>Kirim Push</span>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'OSIS']) && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('mading')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ocean hover:bg-bantan text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Kurasi Mading ({data.kpis.madingPending})</span>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'GURU_BK', 'ADMIN_GURU']) && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('discipline')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer transition-colors"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Catat Poin</span>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']) && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('complaints')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer transition-colors"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" />
                        <span>Pengaduan ({data.kpis.complaintsOpen})</span>
                      </button>
                    )}
                    {canAccess(['SUPER_ADMIN', 'BENDAHARA', 'KEPALA_SEKOLAH']) && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('finance')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>Transaksi BOS</span>
                      </button>
                    )}
                  </section>

                  {overviewFeedback && (
                    <div
                      role="status"
                      className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
                        overviewFeedback.isErr
                          ? 'bg-red-50 text-crimson ring-1 ring-crimson/20'
                          : 'bg-emerald-50 text-leaf ring-1 ring-leaf/20'
                      }`}
                    >
                      <span>{overviewFeedback.msg}</span>
                      <button
                        type="button"
                        onClick={() => setOverviewFeedback(null)}
                        aria-label="Tutup pesan"
                        className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Quick Review Mading OSIS 1-Klik */}
                  {(() => {
                    const canModerateMading = canAccess([
                      'SUPER_ADMIN',
                      'KEPALA_SEKOLAH',
                      'ADMIN_GURU',
                    ]);
                    const pendingMading = data.mading.filter((m) => m.status === 'PENDING_REVIEW');
                    const latestDraft = pendingMading[0];
                    if (!canModerateMading || data.kpis.madingPending <= 0 || !latestDraft) {
                      return null;
                    }
                    return (
                      <section
                        aria-label="Antrean Quick Review Mading OSIS"
                        className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-amber-800">
                            <span>Antrean Mading OSIS ({data.kpis.madingPending} Menunggu)</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-600 font-semibold">
                              {latestDraft.category} · {latestDraft.authorStudentName} (
                              {latestDraft.authorClass})
                            </span>
                          </div>
                          <h3 className="font-heading font-bold text-sm sm:text-base text-ocean truncate">
                            {latestDraft.title}
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            {latestDraft.body}
                          </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={approvingMadingId === latestDraft.id}
                            onClick={() => handleQuickApproveMading(latestDraft)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-leaf hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {approvingMadingId === latestDraft.id
                                ? 'Menyetujui...'
                                : 'Setujui & Tayang'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectTab('mading')}
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            <span>Tinjau Detail</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </section>
                    );
                  })()}

                  {/* Charts + Recent Audit Trail — above the fold on 1280×720 */}
                  <section className="grid lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-7 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 sm:p-5 space-y-2.5">
                      <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
                        Realisasi Anggaran Sekolah ({data.financeSummary.fiscalYear})
                      </h2>
                      <div className="h-56 sm:h-64 w-full">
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

                    <div className="lg:col-span-5 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 sm:p-5 space-y-2.5">
                      <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
                        Aktivitas & Audit Log Terbaru
                      </h2>
                      <div className="divide-y divide-ocean/[0.06] max-h-56 sm:max-h-64 overflow-y-auto text-xs pr-1">
                        {data.auditLogs.slice(0, 8).map((log) => (
                          <div key={log.id} className="py-2 space-y-0.5">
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
                  openTemplateSignal={openTemplateSignal}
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
                  settings={data.settings}
                  classrooms={data.classrooms}
                  students={data.students}
                  schedules={data.schedules}
                  attendance={data.attendance}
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

      {/* Fixed Mobile Bottom Quick-Navigation Bar (RBAC-aware) */}
      <AdminMobileBottomNav
        items={mobileBottomItems}
        activeTab={activeTab}
        onSelectTab={(tab) => handleSelectTab(tab)}
        onOpenMenu={() => setSidebarOpen(true)}
      />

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
              className="max-w-md w-full rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 space-y-4 shadow-2xl"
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
