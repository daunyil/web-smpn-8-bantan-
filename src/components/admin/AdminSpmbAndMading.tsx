import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type { MadingArticle } from '../../types/public';
import type { SpmbRegistration } from '../../types/spmb';
import type { StaffRole } from '../../types/staff';
import { AdminSpmbPanel } from './spmb/AdminSpmbPanel';
import { AdminMadingPanel } from './mading/AdminMadingPanel';

interface AdminSpmbAndMadingProps {
  mode: 'spmb' | 'mading';
  token: string;
  userRoles: StaffRole[];
  settings?: SiteSettings;
  spmbRegistrations: SpmbRegistration[];
  madingArticles: MadingArticle[];
  onRefresh: () => Promise<void>;
}

export const AdminSpmbAndMading: React.FC<AdminSpmbAndMadingProps> = ({
  mode,
  token,
  userRoles,
  settings,
  spmbRegistrations,
  madingArticles,
  onRefresh,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg(null);
    } else {
      setStatusMsg(msg);
      setErrorMsg(null);
    }
  };

  return (
    <div className="space-y-6">
      {(statusMsg || errorMsg) && (
        <div
          role={errorMsg ? 'alert' : 'status'}
          className={`rounded-lg px-4 py-3 text-sm font-medium flex items-center justify-between gap-2 no-print ${
            errorMsg
              ? 'bg-red-50 text-crimson border border-red-200'
              : 'bg-emerald-50 text-leaf border border-emerald-200'
          }`}
        >
          <span>{errorMsg || statusMsg}</span>
          <button
            type="button"
            aria-label="Tutup pesan"
            onClick={() => {
              setStatusMsg(null);
              setErrorMsg(null);
            }}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {mode === 'spmb' ? (
        <AdminSpmbPanel
          token={token}
          settings={settings}
          spmbRegistrations={spmbRegistrations}
          onRefresh={onRefresh}
          onNotify={notify}
        />
      ) : (
        <AdminMadingPanel
          token={token}
          userRoles={userRoles}
          madingArticles={madingArticles}
          onRefresh={onRefresh}
          onNotify={notify}
        />
      )}
    </div>
  );
};
