import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import type { StaffRole } from '../../types';

export interface AuthUserSession {
  token: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    roles: StaffRole[];
  };
}

interface AdminAuthGateProps {
  onAuthenticated: (session: AuthUserSession) => void;
  onBackHome: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({ onAuthenticated, onBackHome }) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);

  // Claim form state
  const [claimName, setClaimName] = useState('Operator & Super Admin SMPN 8 Bantan');
  const [claimPass, setClaimPass] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    apiRequest<{ adminClaimed: boolean; envPasscodeConfigured: boolean }>('/api/auth/status')
      .then((res) => {
        if (!mounted) return;
        setAdminClaimed(res.adminClaimed);
        setEnvConfigured(res.envPasscodeConfigured);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Gagal memeriksa status autentikasi server.');
      })
      .finally(() => {
        if (mounted) setStatusLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (claimPass.length < 6) {
      setError('Kata sandi Super Admin minimal 6 karakter.');
      return;
    }
    if (claimPass !== claimConfirm) {
      setError('Konfirmasi kata sandi tidak sama.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<AuthUserSession>('/api/auth/claim-admin', {
        method: 'POST',
        body: { displayName: claimName, password: claimPass },
      });
      onAuthenticated(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menetapkan kata sandi Super Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<AuthUserSession>('/api/auth/login', {
        method: 'POST',
        body: { username, password },
      });
      onAuthenticated(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Username atau kata sandi tidak sesuai.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="pt-24 pb-20 bg-[#E9EFF6] min-h-screen flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-2xl bg-[#FAFBFD] shadow-md shadow-ocean/[0.06] ring-1 ring-ocean/[0.06] p-7 sm:p-9 space-y-6">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/image_1eeadee5.png"
            alt="Logo SMPN 8 Bantan"
            referrerPolicy="no-referrer"
            className="w-11 h-11 object-contain"
          />
          <div>
            <div className="font-heading font-extrabold text-lg text-ocean">
              Dashboard Admin Terpadu
            </div>
            <div className="text-xs text-slate-500">
              SMPN 8 Bantan · Multi-Peran (Admin, Guru, Bendahara, OSIS)
            </div>
          </div>
        </div>

        {statusLoading ? (
          <div className="py-8 text-center text-sm text-slate-500">Memeriksa keamanan sesi...</div>
        ) : !adminClaimed ? (
          <form onSubmit={handleClaimSubmit} className="space-y-4">
            <div className="rounded-xl bg-[#E9EFF6]/70 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-bantan">
                <KeyRound className="w-4 h-4" />
                <span>Aktivasi Perdana Super Admin</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                Tetapkan kata sandi akun <code className="font-mono font-semibold">admin</code> untuk mengunci dan mulai mengelola seluruh portal SMPN 8 Bantan.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-crimson/[0.08] p-3 flex items-start gap-2 text-xs text-crimson"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="claim-name" className="block text-xs font-semibold text-ocean mb-1">
                Nama Operator / Admin
              </label>
              <input
                id="claim-name"
                type="text"
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>

            <div>
              <label htmlFor="claim-pass" className="block text-xs font-semibold text-ocean mb-1">
                Buat Kata Sandi Baru (Min. 6 Karakter)
              </label>
              <input
                id="claim-pass"
                type="password"
                required
                minLength={6}
                value={claimPass}
                onChange={(e) => setClaimPass(e.target.value)}
                placeholder="Masukkan kata sandi baru"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>

            <div>
              <label htmlFor="claim-confirm" className="block text-xs font-semibold text-ocean mb-1">
                Ulangi Kata Sandi
              </label>
              <input
                id="claim-confirm"
                type="password"
                required
                minLength={6}
                value={claimConfirm}
                onChange={(e) => setClaimConfirm(e.target.value)}
                placeholder="Ketik ulang kata sandi"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white font-heading font-bold text-sm cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Aktifkan & Masuk Dashboard'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-leaf shrink-0" />
              <span>
                {envConfigured
                  ? 'Masuk dengan akun Operator, Guru, Bendahara, BK, atau akun Redaksi OSIS.'
                  : 'Masuk dengan akun Operator, Guru, Bendahara, BK, atau akun Redaksi OSIS yang dibuat Operator.'}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-crimson/[0.08] p-3 flex items-start gap-2 text-xs text-crimson"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-user" className="block text-xs font-semibold text-ocean mb-1">
                Username
              </label>
              <input
                id="login-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: admin atau osis_redaksi"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-xs font-semibold text-ocean mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="login-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-bantan focus:ring-2 focus:ring-bantan/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-ocean cursor-pointer focus-visible:outline-none focus-visible:text-bantan"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-ocean hover:bg-bantan disabled:opacity-60 text-white font-heading font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'Memverifikasi...' : 'Masuk ke Dashboard'}</span>
            </button>

            <p className="text-center text-xs text-slate-500 pt-0.5">
              Lupa kata sandi? Hubungi Operator atau Super Admin sekolah.
            </p>
          </form>
        )}

        <div className="pt-3 border-t border-ocean/[0.06] text-center">
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-semibold text-slate-500 hover:text-ocean cursor-pointer"
          >
            Kembali ke Halaman Utama Sekolah
          </button>
        </div>
      </div>
    </main>
  );
};
