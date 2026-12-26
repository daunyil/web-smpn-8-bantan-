import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import type { PublicBootstrapPayload } from './types';
import { apiRequest } from './lib/api';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { SchoolNavbar, type AppView } from './components/SchoolNavbar';
import { LandingPage } from './components/LandingPage';
import type { AuthUserSession } from './components/admin/AdminAuthGate';

const SpmbPage = lazy(() =>
  import('./components/SpmbPage').then((m) => ({ default: m.SpmbPage }))
);
const FinancePublicPage = lazy(() =>
  import('./components/FinancePublicPage').then((m) => ({ default: m.FinancePublicPage }))
);
const ParentPortalPage = lazy(() =>
  import('./components/ParentPortalPage').then((m) => ({ default: m.ParentPortalPage }))
);
const ComplaintsPage = lazy(() =>
  import('./components/ComplaintsPage').then((m) => ({ default: m.ComplaintsPage }))
);
const AdminAuthGate = lazy(() =>
  import('./components/admin/AdminAuthGate').then((m) => ({ default: m.AdminAuthGate }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function RouteLoadingFallback({ label = 'Memuat halaman...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex-1 min-h-[50vh] flex items-center justify-center bg-slate-50 px-6 py-12"
    >
      <div className="text-center space-y-2.5">
        <div className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-bantan animate-spin mx-auto" />
        <p className="font-heading font-semibold text-ocean text-xs sm:text-sm">{label}</p>
      </div>
    </div>
  );
}

function pathToView(pathname: string): AppView {
  if (pathname.startsWith('/spmb')) return 'spmb';
  if (pathname.startsWith('/keuangan') || pathname.startsWith('/transparansi-keuangan')) {
    return 'keuangan';
  }
  if (pathname.startsWith('/cek-siswa')) return 'cek-siswa';
  if (pathname.startsWith('/pengaduan')) return 'pengaduan';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'home';
}

function viewToPath(view: AppView): string {
  switch (view) {
    case 'spmb':
      return '/spmb';
    case 'keuangan':
      return '/transparansi-keuangan';
    case 'cek-siswa':
      return '/cek-siswa';
    case 'pengaduan':
      return '/pengaduan';
    case 'admin':
      return '/admin';
    default:
      return '/';
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() =>
    typeof window !== 'undefined' ? pathToView(window.location.pathname) : 'home'
  );
  const [publicData, setPublicData] = useState<PublicBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Bearer token stays strictly in React memory (never localStorage/sessionStorage)
  const [adminSession, setAdminSession] = useState<AuthUserSession | null>(null);
  const [openNotifRequested, setOpenNotifRequested] = useState(false);
  const isOnline = useOnlineStatus();

  const isCmsPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cmsPreview') === '1';
  const [previewPayload, setPreviewPayload] = useState<PublicBootstrapPayload | null>(null);

  const loadPublicBootstrap = useCallback(async () => {
    try {
      const payload = await apiRequest<PublicBootstrapPayload>('/api/public/bootstrap');
      setPublicData(payload);
      setLoadError('');
    } catch {
      setLoadError('Gagal memuat portal SMPN 8 Bantan. Pastikan server aktif dan coba muat ulang.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublicBootstrap();
  }, [loadPublicBootstrap]);

  useEffect(() => {
    if (!isCmsPreview) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'SMPN8_CMS_PREVIEW_DRAFT' && event.data?.payload) {
        setPreviewPayload(event.data.payload as PublicBootstrapPayload);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isCmsPreview]);

  useEffect(() => {
    const onPopState = () => {
      setActiveView(pathToView(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (view: AppView, hash?: string) => {
    const nextPath = viewToPath(view);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setActiveView(view);

    if (view === 'home' && hash) {
      window.setTimeout(() => {
        const target = document.getElementById(hash);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenAnnouncements = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setActiveView('home');
    setOpenNotifRequested(true);
  }, []);

  const handleNotifHandled = useCallback(() => {
    setOpenNotifRequested(false);
  }, []);

  const handleAdminLogout = async () => {
    if (adminSession) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST', token: adminSession.token });
      } catch {
        // ignore logout network errors
      }
    }
    setAdminSession(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="text-center space-y-3">
          <img
            src="/assets/aistudio/image_1eeadee5.png"
            alt="Logo SMPN 8 Bantan"
            className="w-16 h-16 object-contain mx-auto"
          />
          <p className="font-heading font-bold text-ocean text-sm">
            Memuat Portal Resmi SMPN 8 Bantan...
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !publicData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4">
          <h1 className="font-heading font-bold text-lg text-ocean">Koneksi Portal Terganggu</h1>
          <p className="text-sm text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={loadPublicBootstrap}
            className="px-5 py-2.5 rounded-lg bg-bantan text-white text-sm font-bold cursor-pointer"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  // Dedicated full-width workspace layout when logged into Admin Dashboard
  if (activeView === 'admin' && adminSession) {
    return (
      <>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
              <RouteLoadingFallback label="Memuat Dashboard Admin..." />
            </div>
          }
        >
          <AdminDashboard
            session={adminSession}
            onLogout={handleAdminLogout}
            onPublicDataChanged={loadPublicBootstrap}
            onBackHome={() => handleNavigate('home')}
          />
        </Suspense>
        {!isOnline && (
          <div
            role="status"
            className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
          >
            <WifiOff className="w-4 h-4" />
            <span>Mode Luring — Menampilkan data tersimpan</span>
          </div>
        )}
      </>
    );
  }

  const effectiveData = isCmsPreview && previewPayload ? previewPayload : publicData;

  if (isCmsPreview) {
    return (
      <div className="min-h-screen flex flex-col">
        <SchoolNavbar
          settings={effectiveData.settings}
          activeView="home"
          onNavigate={() => {}}
          onOpenAnnouncements={() => {}}
        />
        <LandingPage
          data={effectiveData}
          onNavigate={() => {}}
          openNotifRequested={false}
          onNotifHandled={() => {}}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SchoolNavbar
        settings={publicData.settings}
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenAnnouncements={handleOpenAnnouncements}
      />

      {activeView === 'home' && (
        <LandingPage
          data={publicData}
          onNavigate={handleNavigate}
          openNotifRequested={openNotifRequested}
          onNotifHandled={handleNotifHandled}
        />
      )}
      {activeView !== 'home' && (
        <Suspense
          fallback={
            <RouteLoadingFallback
              label={
                activeView === 'admin'
                  ? 'Memuat gerbang autentikasi admin...'
                  : 'Memuat halaman...'
              }
            />
          }
        >
          {activeView === 'spmb' && <SpmbPage settings={publicData.settings} />}
          {activeView === 'keuangan' && (
            <FinancePublicPage
              finance={publicData.financePublic}
              schoolName={publicData.settings.schoolName}
            />
          )}
          {activeView === 'cek-siswa' && <ParentPortalPage settings={publicData.settings} />}
          {activeView === 'pengaduan' && (
            <ComplaintsPage settings={publicData.settings} onNavigate={handleNavigate} />
          )}
          {activeView === 'admin' && (
            <AdminAuthGate
              onAuthenticated={(sess) => setAdminSession(sess)}
              onBackHome={() => handleNavigate('home')}
            />
          )}
        </Suspense>
      )}

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
        >
          <WifiOff className="w-4 h-4" />
          <span>Mode Luring — Menampilkan data tersimpan</span>
        </div>
      )}
    </div>
  );
}
