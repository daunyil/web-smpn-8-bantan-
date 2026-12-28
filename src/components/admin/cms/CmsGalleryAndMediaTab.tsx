import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  FolderOpen,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { GalleryItem, MediaLibraryAsset } from '../../../types';
import { apiRequest, ApiError } from '../../../lib/api';
import { CMS_PRESET_MEDIA_ASSETS } from '../../../lib/cmsStudio';
import { ImageMediaPicker } from './ImageMediaPicker';

interface CmsGalleryAndMediaTabProps {
  token: string;
  gallery: GalleryItem[];
  mediaLibrary: MediaLibraryAsset[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const CmsGalleryAndMediaTab: React.FC<CmsGalleryAndMediaTabProps> = ({
  token,
  gallery,
  mediaLibrary,
  onRefresh,
  onNotify,
}) => {
  const [innerTab, setInnerTab] = useState<'gallery' | 'media'>('gallery');

  // Gallery state
  const [showAddForm, setShowAddForm] = useState(false);
  const [galSearch, setGalSearch] = useState('');
  const [galCatFilter, setGalCatFilter] = useState('ALL');
  const [galTitle, setGalTitle] = useState('');
  const [galDesc, setGalDesc] = useState('');
  const [galCat, setGalCat] = useState('Kegiatan');
  const [galPhoto, setGalPhoto] = useState(CMS_PRESET_MEDIA_ASSETS[0].url);
  const [adding, setAdding] = useState(false);

  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Media Library state
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaCatFilter, setMediaCatFilter] = useState('ALL');
  const [previewAsset, setPreviewAsset] = useState<MediaLibraryAsset | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingItem && !previewAsset) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingItem(null);
        setPreviewAsset(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingItem, previewAsset]);

  const galleryCategories = useMemo(
    () => Array.from(new Set(gallery.map((g) => g.category).filter(Boolean))).sort(),
    [gallery]
  );

  const filteredGallery = useMemo(() => {
    const q = galSearch.trim().toLowerCase();
    return gallery.filter((g) => {
      const catOk = galCatFilter === 'ALL' || g.category === galCatFilter;
      const qOk = !q || `${g.title} ${g.description} ${g.category}`.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [gallery, galSearch, galCatFilter]);

  const mediaCategories = useMemo(
    () => Array.from(new Set(mediaLibrary.map((m) => m.category))).sort(),
    [mediaLibrary]
  );

  const filteredMedia = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    return mediaLibrary.filter((m) => {
      const catOk = mediaCatFilter === 'ALL' || m.category === mediaCatFilter;
      const qOk =
        !q ||
        `${m.label} ${m.category} ${m.usages.join(' ')}`.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [mediaLibrary, mediaSearch, mediaCatFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      await apiRequest('/api/admin/gallery', {
        method: 'POST',
        token,
        body: { title: galTitle, description: galDesc, category: galCat, photo: galPhoto },
      });
      setGalTitle('');
      setGalDesc('');
      setGalCat('Kegiatan');
      setShowAddForm(false);
      await onRefresh();
      onNotify('Dokumentasi galeri baru ditambahkan.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menambah foto galeri.', true);
    } finally {
      setAdding(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      await apiRequest(`/api/admin/gallery/${editingItem.id}`, {
        method: 'PUT',
        token,
        body: {
          title: editingItem.title,
          description: editingItem.description,
          category: editingItem.category,
          photo: editingItem.photo,
        },
      });
      setEditingItem(null);
      await onRefresh();
      onNotify('Foto galeri berhasil diperbarui.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal memperbarui foto galeri.', true);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/gallery/${id}`, { method: 'DELETE', token });
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('Foto galeri dihapus.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menghapus foto galeri.', true);
    }
  };

  const handleCopyUrl = async (asset: MediaLibraryAsset) => {
    if (asset.url.startsWith('data:')) {
      onNotify('Aset ini tersimpan sebagai unggahan lokal. Gunakan langsung melalui tombol Pustaka Media saat mengedit.');
      return;
    }
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === asset.id ? null : prev)), 2000);
      onNotify(`Tautan "${asset.label}" disalin ke clipboard.`);
    } catch {
      onNotify('Tidak dapat menyalin tautan otomatis di browser ini.', true);
    }
  };

  return (
    <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-5">
      {/* Header + Inner Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-heading font-bold text-base text-ocean">
            Galeri Kegiatan &amp; Pustaka Media Terpusat
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Edit penuh dokumentasi foto galeri atau pantau seluruh aset gambar yang aktif dipakai di portal.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#F3F6FA] p-1 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setInnerTab('gallery')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              innerTab === 'gallery' ? 'bg-ocean text-white' : 'text-slate-600 hover:text-ocean'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Galeri ({gallery.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setInnerTab('media')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              innerTab === 'media' ? 'bg-ocean text-white' : 'text-slate-600 hover:text-ocean'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Pustaka Media ({mediaLibrary.length})</span>
          </button>
        </div>
      </div>

      {innerTab === 'gallery' ? (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Cari foto galeri"
                  placeholder="Cari judul atau keterangan..."
                  value={galSearch}
                  onChange={(e) => setGalSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-bantan"
                />
              </div>
              <select
                aria-label="Filter kategori galeri"
                value={galCatFilter}
                onChange={(e) => setGalCatFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="ALL">Semua Kategori ({gallery.length})</option>
                {galleryCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold whitespace-nowrap cursor-pointer self-start sm:self-center"
            >
              {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showAddForm ? 'Tutup Form' : 'Tambah Foto'}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAdd}
              className="rounded-xl bg-[#F3F6FA] p-4 space-y-3"
            >
              <div className="text-xs font-bold text-ocean">Tambah Foto Dokumentasi Baru</div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Judul foto kegiatan *"
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                />
                <input
                  type="text"
                  value={galCat}
                  onChange={(e) => setGalCat(e.target.value)}
                  placeholder="Kategori"
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs focus:outline-none focus:border-bantan"
                />
              </div>
              <input
                type="text"
                placeholder="Deskripsi singkat foto..."
                value={galDesc}
                onChange={(e) => setGalDesc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
              <ImageMediaPicker
                id="cms-gallery-add-upload"
                label="Pilih Sumber Foto Galeri"
                value={galPhoto}
                onChange={setGalPhoto}
                onError={(msg) => msg && onNotify(msg, true)}
                presets={CMS_PRESET_MEDIA_ASSETS}
                mediaLibrary={mediaLibrary}
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={adding}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{adding ? 'Menyimpan...' : 'Simpan ke Galeri'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Gallery Grid */}
          {filteredGallery.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              Tidak ada foto galeri yang sesuai filter.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGallery.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl overflow-hidden bg-[#F3F6FA] ring-1 ring-ocean/[0.05] flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={g.photo}
                      alt={g.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-bantan">{g.category}</div>
                      <div className="text-sm font-heading font-bold text-ocean leading-snug line-clamp-1">
                        {g.title}
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-2">
                        {g.description || 'Tanpa deskripsi tambahan.'}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setEditingItem(g)}
                        aria-label={`Edit foto ${g.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-bantan text-ocean hover:text-bantan text-xs font-semibold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {confirmDeleteId === g.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(g.id)}
                            className="px-2 py-1 rounded bg-crimson text-white text-[11px] font-bold cursor-pointer"
                          >
                            Yakin?
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(g.id)}
                          aria-label={`Hapus foto ${g.title}`}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-crimson hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Pustaka Media Terpusat */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Cari aset media"
                placeholder="Cari nama aset atau lokasi pakai..."
                value={mediaSearch}
                onChange={(e) => setMediaSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-bantan"
              />
            </div>
            <select
              aria-label="Filter kategori media"
              value={mediaCatFilter}
              onChange={(e) => setMediaCatFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">Semua Sumber ({mediaLibrary.length})</option>
              {mediaCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMedia.map((asset) => (
              <div
                key={asset.id}
                className="rounded-xl overflow-hidden bg-[#F3F6FA] ring-1 ring-ocean/[0.05] flex flex-col"
              >
                <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                  <img
                    src={asset.url}
                    alt={asset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      {asset.category}
                      {asset.isPreset ? ' · Preset Bawaan' : ''}
                    </div>
                    <div className="text-sm font-heading font-bold text-ocean truncate">
                      {asset.label}
                    </div>
                    <div className="text-xs text-slate-600 line-clamp-2">
                      {asset.usages.length > 0
                        ? `Dipakai di: ${asset.usages.join(', ')}`
                        : 'Siap digunakan di Hero, Sambutan, atau Galeri.'}
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-ocean text-ocean text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat</span>
                    </button>
                    {!asset.url.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(asset)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-bantan text-bantan text-xs font-semibold cursor-pointer"
                      >
                        {copiedId === asset.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin URL</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Portal-Mounted Gallery Edit Modal */}
      {editingItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Edit foto ${editingItem.title}`}
            onClick={() => setEditingItem(null)}
            className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleSaveEdit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-ocean/[0.06] pb-3">
                <h3 className="font-heading font-bold text-base text-ocean">
                  Edit Foto Galeri
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  aria-label="Tutup modal edit galeri"
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="edit-gal-title" className="block text-xs font-semibold text-ocean mb-1">
                    Judul Foto Kegiatan *
                  </label>
                  <input
                    id="edit-gal-title"
                    type="text"
                    required
                    value={editingItem.title}
                    onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="edit-gal-cat" className="block text-xs font-semibold text-ocean mb-1">
                    Kategori
                  </label>
                  <input
                    id="edit-gal-cat"
                    type="text"
                    value={editingItem.category}
                    onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-gal-desc" className="block text-xs font-semibold text-ocean mb-1">
                  Deskripsi Foto
                </label>
                <textarea
                  id="edit-gal-desc"
                  rows={2}
                  value={editingItem.description}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="aspect-[16/9] max-h-48 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={editingItem.photo}
                  alt={editingItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <ImageMediaPicker
                id="cms-gallery-edit-upload"
                label="Ganti Foto (Preset, Pustaka Media, Unggah, atau URL)"
                value={editingItem.photo}
                onChange={(url) => setEditingItem({ ...editingItem, photo: url })}
                onError={(msg) => msg && onNotify(msg, true)}
                presets={CMS_PRESET_MEDIA_ASSETS}
                mediaLibrary={mediaLibrary}
              />

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Portal-Mounted Media Asset Full Preview */}
      {previewAsset &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau ${previewAsset.label}`}
            onClick={() => setPreviewAsset(null)}
            className="fixed inset-0 z-[100] bg-ocean/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-3.5 bg-ocean text-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-heading font-bold text-sm truncate">{previewAsset.label}</div>
                  <div className="text-[11px] text-blue-200">{previewAsset.category}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewAsset(null)}
                  aria-label="Tutup pratinjau media"
                  className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-slate-900 flex items-center justify-center max-h-[60vh] overflow-hidden">
                <img
                  src={previewAsset.url}
                  alt={previewAsset.label}
                  referrerPolicy="no-referrer"
                  className="max-h-[60vh] w-auto object-contain"
                />
              </div>
              <div className="p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {previewAsset.usages.length > 0
                    ? `Digunakan pada: ${previewAsset.usages.join(' · ')}`
                    : 'Belum dipakai pada slot halaman depan.'}
                </span>
                {!previewAsset.url.startsWith('data:') && (
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(previewAsset)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-bantan text-bantan font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin URL</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
