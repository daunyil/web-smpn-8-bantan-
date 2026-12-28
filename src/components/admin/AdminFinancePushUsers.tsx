import React, { useState } from 'react';
import { BellRing, Download, FileSpreadsheet, Plus, Printer, Trash2, UserPlus } from 'lucide-react';
import type {
  AuditLog,
  FinanceTransaction,
  FinanceType,
  PublicFinanceSummary,
  PushNotificationRecord,
  PushSegment,
  StaffRole,
  StaffUserPublic,
} from '../../types';
import { apiRequest, ApiError } from '../../lib/api';
import { formatRupiah } from '../../lib/schoolLogic';
import { showLocalBrowserNotification } from '../../hooks/usePWAInstall';
import { ExcelBulkImportModal } from './ExcelBulkImportModal';

interface AdminFinancePushUsersProps {
  mode: 'finance' | 'push' | 'users';
  token: string;
  financeSummary: PublicFinanceSummary;
  financeTransactions: FinanceTransaction[];
  auditLogs: AuditLog[];
  pushNotifications: PushNotificationRecord[];
  staffUsers: StaffUserPublic[];
  onRefresh: () => Promise<void>;
}

const ALL_ROLES: { role: StaffRole; label: string }[] = [
  { role: 'SUPER_ADMIN', label: 'Super Admin' },
  { role: 'KEPALA_SEKOLAH', label: 'Kepala Sekolah' },
  { role: 'BENDAHARA', label: 'Bendahara' },
  { role: 'ADMIN_GURU', label: 'Admin Guru / Gate Mading' },
  { role: 'GURU_BK', label: 'Guru BK / Kesiswaan' },
  { role: 'OSIS', label: 'Pengurus OSIS (Draf Mading)' },
];

export const AdminFinancePushUsers: React.FC<AdminFinancePushUsersProps> = ({
  mode,
  token,
  financeSummary,
  financeTransactions,
  auditLogs,
  pushNotifications,
  staffUsers,
  onRefresh,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showFinanceImport, setShowFinanceImport] = useState(false);

  // Finance form
  const [fDate, setFDate] = useState(new Date().toISOString().slice(0, 10));
  const [fQuarter, setFQuarter] = useState<'TW 1' | 'TW 2' | 'TW 3' | 'TW 4'>('TW 4');
  const [fType, setFType] = useState<FinanceType>('PENGELUARAN');
  const [fCategory, setFCategory] = useState('Sarana & Prasarana');
  const [fDesc, setFDesc] = useState('');
  const [fAmount, setFAmount] = useState('');
  const [fReceipt, setFReceipt] = useState('');

  // Push broadcast form
  const [pTitle, setPTitle] = useState('');
  const [pMessage, setPMessage] = useState('');
  const [pSegment, setPSegment] = useState<PushSegment>('SEMUA');

  // New staff user form
  const [uUsername, setUUsername] = useState('');
  const [uDisplay, setUDisplay] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRoles, setURoles] = useState<StaffRole[]>(['OSIS']);

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  };

  const handleAddFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/finance', {
        method: 'POST',
        token,
        body: {
          date: fDate,
          quarter: fQuarter,
          type: fType,
          category: fCategory,
          description: fDesc,
          amount: Number(fAmount),
          receiptCode: fReceipt || undefined,
        },
      });
      setFDesc('');
      setFAmount('');
      setFReceipt('');
      await onRefresh();
      notify('Transaksi keuangan dicatat, audit trail diperbarui, dan grafik transparansi publik disinkronkan.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menyimpan transaksi keuangan.', true);
    }
  };

  const handleDeleteFinance = async (id: string) => {
    await apiRequest(`/api/admin/finance/${id}`, { method: 'DELETE', token });
    await onRefresh();
    notify('Transaksi dihapus dan dicatat pada Audit Trail.');
  };

  const exportFinanceCsv = () => {
    const header = 'Tanggal,Triwulan,Jenis,Pos Anggaran,Uraian,Nominal,No Kuitansi Internal,Pencatat';
    const rows = financeTransactions.map(
      (tx) =>
        `"${tx.date}","${tx.quarter}","${tx.type}","${tx.category}","${tx.description}",${tx.amount},"${tx.receiptCode || '-'}","${tx.createdBy}"`
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `buku_kas_smpn8_bantan_${financeSummary.fiscalYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBroadcastPush = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/push/broadcast', {
        method: 'POST',
        token,
        body: { title: pTitle, message: pMessage, segment: pSegment },
      });
      showLocalBrowserNotification(pTitle, pMessage);
      setPTitle('');
      setPMessage('');
      await onRefresh();
      notify(`Pengumuman push berhasil dikirim ke segmen ${pSegment}.`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal mengirim notifikasi push.', true);
    }
  };

  const toggleRole = (role: StaffRole) => {
    setURoles((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        token,
        body: {
          username: uUsername,
          displayName: uDisplay,
          password: uPassword,
          roles: uRoles,
        },
      });
      setUUsername('');
      setUDisplay('');
      setUPassword('');
      await onRefresh();
      notify('Akun staf / OSIS baru berhasil dibuat dengan kata sandi terenkripsi.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal membuat akun baru.', true);
    }
  };

  return (
    <div className="space-y-6 lg:space-y-4">
      {statusMsg && (
        <div role="status" className="rounded-xl bg-emerald-500/[0.08] px-4 py-3 text-sm text-leaf font-medium">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-xl bg-crimson/[0.08] px-4 py-3 text-sm text-crimson font-medium">
          {errorMsg}
        </div>
      )}

      {mode === 'finance' && (
        <div className="space-y-6 lg:space-y-4">
          {/* Summary Strip */}
          <div className="grid sm:grid-cols-3 gap-4 lg:gap-3.5">
            <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4">
              <div className="text-xs text-slate-500">Total Pemasukan</div>
              <div className="font-mono text-xl font-bold text-leaf mt-1 tabular-nums">
                {formatRupiah(financeSummary.totalIncome)}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4">
              <div className="text-xs text-slate-500">Total Pengeluaran</div>
              <div className="font-mono text-xl font-bold text-ocean mt-1 tabular-nums">
                {formatRupiah(financeSummary.totalExpense)}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4">
              <div className="text-xs text-slate-500">Saldo Kas Sekolah</div>
              <div className="font-mono text-xl font-bold text-bantan mt-1 tabular-nums">
                {formatRupiah(financeSummary.currentBalance)}
              </div>
            </div>
          </div>

          {/* Form Input Transaksi Bendahara */}
          <form
            onSubmit={handleAddFinance}
            className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 lg:p-4 xl:p-5 space-y-4 no-print"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-heading font-bold text-lg text-ocean">
                  Pembukuan Kas & Dana BOS Internal
                </h2>
                <p className="text-xs text-slate-500">
                  Kode kuitansi hanya tersimpan di panel internal dan tidak pernah diekspos ke halaman publik.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFinanceImport(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-leaf" />
                  <span>Impor Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={exportFinanceCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-ocean text-xs font-semibold hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor Excel/CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ocean text-white text-xs font-semibold hover:bg-bantan whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak PDF</span>
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="date"
                required
                value={fDate}
                onChange={(e) => setFDate(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={fQuarter}
                onChange={(e) => setFQuarter(e.target.value as 'TW 1' | 'TW 2' | 'TW 3' | 'TW 4')}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="TW 1">Triwulan 1 (TW 1)</option>
                <option value="TW 2">Triwulan 2 (TW 2)</option>
                <option value="TW 3">Triwulan 3 (TW 3)</option>
                <option value="TW 4">Triwulan 4 (TW 4)</option>
              </select>
              <select
                value={fType}
                onChange={(e) => setFType(e.target.value as FinanceType)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="PENGELUARAN">Pengeluaran</option>
                <option value="PEMASUKAN">Pemasukan</option>
              </select>
              <select
                value={fCategory}
                onChange={(e) => setFCategory(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="Dana BOS Reguler">Dana BOS Reguler</option>
                <option value="Sarana & Prasarana">Sarana & Prasarana</option>
                <option value="Pengembangan Perpustakaan & Literasi">Pengembangan Perpustakaan & Literasi</option>
                <option value="Kegiatan Pembelajaran & Ekstrakurikuler">Kegiatan Pembelajaran & Ekstrakurikuler</option>
                <option value="Operasional & Daya Jasa">Operasional & Daya Jasa</option>
              </select>
              <input
                type="number"
                required
                min={1000}
                placeholder="Nominal Rupiah (mis. 2500000) *"
                value={fAmount}
                onChange={(e) => setFAmount(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
              <input
                type="text"
                placeholder="No. Kuitansi Internal (mis. KW-BOS-080)"
                value={fReceipt}
                onChange={(e) => setFReceipt(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
              <input
                type="text"
                required
                placeholder="Uraian lengkap transaksi *"
                value={fDesc}
                onChange={(e) => setFDesc(e.target.value)}
                className="sm:col-span-3 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Simpan Transaksi</span>
            </button>
          </form>

          {/* Buku Kas Internal */}
          <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                  <th className="py-3 px-4 lg:py-2.5 lg:px-3">Tanggal / TW</th>
                  <th className="py-3 px-4 lg:py-2.5 lg:px-3">Pos & Uraian</th>
                  <th className="py-3 px-4 lg:py-2.5 lg:px-3">Kuitansi Internal</th>
                  <th className="py-3 px-4 lg:py-2.5 lg:px-3 text-right">Nominal</th>
                  <th className="py-3 px-4 lg:py-2.5 lg:px-3 text-right no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ocean/[0.06]">
                {financeTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 px-4 lg:py-2.5 lg:px-3 font-mono text-xs whitespace-nowrap tabular-nums">
                      {tx.date} · {tx.quarter}
                    </td>
                    <td className="py-3 px-4 lg:py-2.5 lg:px-3">
                      <div className="font-semibold text-ocean">{tx.category}</div>
                      <div className="text-xs text-slate-600">{tx.description}</div>
                    </td>
                    <td className="py-3 px-4 lg:py-2.5 lg:px-3 font-mono text-xs text-slate-600">
                      {tx.receiptCode || '-'}
                    </td>
                    <td
                      className={`py-3 px-4 lg:py-2.5 lg:px-3 font-mono font-bold text-right whitespace-nowrap tabular-nums ${
                        tx.type === 'PEMASUKAN' ? 'text-leaf' : 'text-ocean'
                      }`}
                    >
                      {tx.type === 'PEMASUKAN' ? '+' : '-'} {formatRupiah(tx.amount)}
                    </td>
                    <td className="py-3 px-4 lg:py-2.5 lg:px-3 text-right no-print">
                      <button
                        type="button"
                        onClick={() => handleDeleteFinance(tx.id)}
                        aria-label={`Hapus transaksi ${tx.description}`}
                        className="text-slate-400 hover:text-crimson cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Audit Trail Keuangan */}
          <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 space-y-3 no-print">
            <h3 className="font-heading font-bold text-base text-ocean">Audit Trail Keuangan</h3>
            <div className="divide-y divide-ocean/[0.06] text-xs">
              {auditLogs
                .filter((a) => a.module === 'Keuangan')
                .slice(0, 8)
                .map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <strong className="text-ocean">{log.actorName}</strong> — {log.detail}
                    </div>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {new Date(log.timestamp).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {mode === 'push' && (
        <div className="space-y-6 lg:space-y-4">
          <form
            onSubmit={handleBroadcastPush}
            className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 lg:p-4 xl:p-5 space-y-4"
          >
            <div>
              <h2 className="font-heading font-bold text-lg text-ocean">
                Kirim Pengumuman Push Notification (PWA / Web Push)
              </h2>
              <p className="text-xs text-slate-500">
                Siarkan pengumuman darurat, jadwal ujian, atau info rapat komite berdasarkan segmen penerima.
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Judul notifikasi *"
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={pSegment}
                onChange={(e) => setPSegment(e.target.value as PushSegment)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="SEMUA">Seluruh Pelanggan</option>
                <option value="ORANG_TUA">Orang Tua / Wali Murid</option>
                <option value="GURU">Seluruh Guru & Staf</option>
                <option value="OSIS">Pengurus OSIS</option>
                <option value="KELAS_VII">Orang Tua Kelas VII</option>
                <option value="KELAS_VIII">Orang Tua Kelas VIII</option>
                <option value="KELAS_IX">Orang Tua Kelas IX</option>
              </select>
              <textarea
                rows={3}
                required
                placeholder="Isi pengumuman penting kepada siswa dan orang tua *"
                value={pMessage}
                onChange={(e) => setPMessage(e.target.value)}
                className="sm:col-span-3 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
            >
              <BellRing className="w-4 h-4" />
              <span>Kirim Siaran Notifikasi Push</span>
            </button>
          </form>

          <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] divide-y divide-ocean/[0.06]">
            <div className="p-5 lg:px-4 lg:py-3 border-b border-ocean/[0.06]">
              <h3 className="font-heading font-bold text-base text-ocean">
                Riwayat Pengiriman Notifikasi ({pushNotifications.length})
              </h3>
            </div>
            {pushNotifications.map((n) => (
              <div key={n.id} className="p-4 sm:px-5 space-y-1">
                <div className="text-xs text-slate-500">
                  <span className="font-bold text-bantan">{n.segment}</span>
                  {' · '}
                  <span>{n.triggerType}</span>
                  {' · '}
                  <span>Terkirim ke {n.deliveredCount} perangkat</span>
                  {' · '}
                  <span>{new Date(n.sentAt).toLocaleString('id-ID')}</span>
                </div>
                <div className="font-heading font-bold text-sm text-ocean">{n.title}</div>
                <div className="text-xs sm:text-sm text-slate-600">{n.message}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'users' && (
        <div className="space-y-6 lg:space-y-4">
          <form
            onSubmit={handleCreateUser}
            className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 lg:p-4 xl:p-5 space-y-4"
          >
            <div>
              <h2 className="font-heading font-bold text-lg text-ocean">
                Manajemen Akun & Penugasan Multi-Peran (RBAC)
              </h2>
              <p className="text-xs text-slate-500">
                Satu akun guru dapat merangkap beberapa peran (misal: Admin Guru Gate Mading + Guru BK). Akun OSIS otomatis terkunci dari izin publikasi langsung.
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Username (mis. osis_bantan) *"
                value={uUsername}
                onChange={(e) => setUUsername(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
              <input
                type="text"
                required
                placeholder="Nama Tampilan *"
                value={uDisplay}
                onChange={(e) => setUDisplay(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Kata Sandi (min. 6 karakter) *"
                value={uPassword}
                onChange={(e) => setUPassword(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
              {ALL_ROLES.map(({ role, label }) => (
                <label key={role} className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={uRoles.includes(role)}
                    onChange={() => toggleRole(role)}
                    className="w-4 h-4 accent-[#165BD8]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Buat Akun Staf / OSIS</span>
            </button>
          </form>

          <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] divide-y divide-ocean/[0.06]">
            {staffUsers.map((u) => (
              <div key={u.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-heading font-bold text-sm text-ocean">
                    {u.displayName}{' '}
                    <span className="font-mono text-xs text-slate-500">(@{u.username})</span>
                  </div>
                  <div className="text-xs text-bantan font-medium mt-0.5">{u.roles.join(' · ')}</div>
                </div>
                <span className="text-xs font-semibold text-leaf">Aktif</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ExcelBulkImportModal
        open={showFinanceImport}
        entity="finance"
        token={token}
        onClose={() => setShowFinanceImport(false)}
        onImported={async (res) => {
          await onRefresh();
          notify(res.message);
        }}
      />
    </div>
  );
};
