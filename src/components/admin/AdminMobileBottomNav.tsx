import React from 'react';
import {
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import type { MobileBottomNavItem, MobileNavItemId, MobileNavTabId } from '../../lib/adminMobileNav';

interface AdminMobileBottomNavProps {
  items: MobileBottomNavItem[];
  activeTab: string;
  onSelectTab: (tab: MobileNavTabId) => void;
  onOpenMenu: () => void;
}

const ICONS: Record<MobileNavItemId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  siakad: GraduationCap,
  discipline: ShieldAlert,
  spmb: ClipboardCheck,
  complaints: MessageSquareWarning,
  mading: FileText,
  finance: Wallet,
  menu: Menu,
};

export const AdminMobileBottomNav: React.FC<AdminMobileBottomNavProps> = ({
  items,
  activeTab,
  onSelectTab,
  onOpenMenu,
}) => {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Navigasi Cepat Admin HP"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAFBFD]/95 backdrop-blur-md border-t border-ocean/[0.08] shadow-[0_-4px_20px_rgba(12,35,64,0.06)] no-print pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className="grid items-stretch"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const Icon = ICONS[item.id];
          const isMenu = item.id === 'menu';
          const isActive = !isMenu && activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (isMenu) {
                  onOpenMenu();
                } else {
                  onSelectTab(item.id as MobileNavTabId);
                }
              }}
              className={`relative min-h-[58px] px-1 py-2 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive ? 'text-bantan' : 'text-slate-600 active:bg-[#E9EFF6]/70'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-bantan"
                />
              )}
              <span className="relative inline-flex">
                <Icon className="w-5 h-5" />
                {item.badge && item.badge > 0 && (
                  <span
                    aria-label={`${item.badge} menunggu`}
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-crimson text-white text-[10px] font-bold leading-4 text-center tabular-nums"
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-tight whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
