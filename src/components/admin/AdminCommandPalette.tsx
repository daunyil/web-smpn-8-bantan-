import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CornerDownLeft, Search, X } from 'lucide-react';
import type {
  Announcement,
  SchoolComplaint,
  SchoolEvent,
  SpmbRegistration,
  StaffRole,
  Student,
  Teacher,
} from '../../types';
import {
  searchAdminQuickItems,
  type AdminQuickSearchItem,
  type QuickSearchGroup,
} from '../../lib/cmsStudio';

interface AdminCommandPaletteProps {
  open: boolean;
  roles: StaffRole[];
  announcements: Announcement[];
  events: SchoolEvent[];
  teachers: Teacher[];
  students: Student[];
  spmbRegistrations: SpmbRegistration[];
  complaints: SchoolComplaint[];
  onClose: () => void;
  onSelect: (item: AdminQuickSearchItem) => void;
}

const GROUP_ORDER: QuickSearchGroup[] = ['CMS Studio', 'Navigasi', 'Aksi Cepat', 'Data'];

export const AdminCommandPalette: React.FC<AdminCommandPaletteProps> = ({
  open,
  roles,
  announcements,
  events,
  teachers,
  students,
  spmbRegistrations,
  complaints,
  onClose,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const results = useMemo(
    () =>
      searchAdminQuickItems({
        query,
        roles,
        announcements,
        events,
        teachers,
        students,
        spmbRegistrations,
        complaints,
        limit: 24,
      }),
    [query, roles, announcements, events, teachers, students, spmbRegistrations, complaints]
  );

  const orderedGroups = useMemo(() => {
    const map = new Map<QuickSearchGroup, AdminQuickSearchItem[]>();
    for (const item of results) {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    }
    return GROUP_ORDER.filter((g) => map.has(g)).map((group) => ({
      group,
      items: map.get(group)!,
    }));
  }, [results]);

  const flatOrdered = useMemo(
    () => orderedGroups.flatMap((g) => g.items),
    [orderedGroups]
  );

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatOrdered.length === 0 ? 0 : (prev + 1) % flatOrdered.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatOrdered.length === 0
            ? 0
            : (prev - 1 + flatOrdered.length) % flatOrdered.length
        );
      } else if (e.key === 'Enter' && flatOrdered[activeIndex]) {
        e.preventDefault();
        onSelect(flatOrdered[activeIndex]);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, flatOrdered, activeIndex, onClose, onSelect]);

  if (!open || typeof document === 'undefined') return null;

  let runningIndex = -1;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Cepat & Navigasi Admin"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-start justify-center p-4 pt-[10vh]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[75vh] rounded-2xl bg-[#FAFBFD] shadow-2xl ring-1 ring-ocean/[0.08] flex flex-col overflow-hidden"
      >
        {/* Search Input */}
        <div className="px-4 py-3.5 border-b border-ocean/[0.08] flex items-center gap-3 shrink-0">
          <Search className="w-4 h-4 text-bantan shrink-0" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-label="Cari modul, menu CMS, guru, siswa, pengumuman, atau tiket SPMB"
            placeholder="Cari modul, CMS, guru, siswa, pengumuman, atau SPMB..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-0 text-sm text-ocean placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Results */}
        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {orderedGroups.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Tidak ditemukan hasil untuk <span className="font-semibold text-ocean">"{query}"</span>.
            </div>
          ) : (
            orderedGroups.map(({ group, items }) => (
              <div key={group} className="space-y-1">
                <div className="px-3 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {group}
                </div>
                {items.map((item) => {
                  runningIndex += 1;
                  const idx = runningIndex;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelect(item);
                        onClose();
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        active ? 'bg-[#E9EFF6] text-ocean' : 'text-slate-700 hover:bg-[#F3F6FA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-ocean truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 ${active ? 'text-bantan' : 'text-slate-300'}`}
                        aria-hidden="true"
                      >
                        {active ? (
                          <CornerDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Shortcut Footer */}
        <div className="px-4 py-2.5 border-t border-ocean/[0.06] bg-[#F3F6FA] text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span>
            Gunakan panah <span className="font-mono font-semibold text-ocean">↑↓</span> untuk memilih dan{' '}
            <span className="font-mono font-semibold text-ocean">Enter</span> untuk membuka
          </span>
          <span className="font-mono text-slate-400">Esc untuk tutup</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
