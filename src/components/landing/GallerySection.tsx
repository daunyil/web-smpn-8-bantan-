import React from 'react';
import type { GalleryItem } from '../../types/public';
import { RevealSection, SafeImage, StaggerGrid } from './landingPrimitives';

interface GallerySectionProps {
  gallery: GalleryItem[];
  onOpenLightbox: (item: GalleryItem) => void;
  surfaceTone?: 'alt' | 'base';
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  gallery,
  onOpenLightbox,
  surfaceTone = 'alt',
}) => {
  const sectionBg = surfaceTone === 'alt' ? 'bg-[#E9EFF6]' : 'bg-[#F3F6FA]';
  const cardRing = surfaceTone === 'base' ? 'ring-1 ring-ocean/[0.05]' : '';

  return (
    <RevealSection id="galeri" className={`py-10 sm:py-14 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-bantan">Dokumentasi Sekolah</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
              Galeri Kegiatan & Fasilitas
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Pilih foto untuk membuka tampilan layar penuh
          </p>
        </div>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4" staggerMs={70}>
          {gallery.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenLightbox(item)}
              className={`group relative w-full aspect-[4/3] rounded-xl overflow-hidden text-left bg-[#FAFBFD] shadow-sm shadow-ocean/[0.05] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-ocean/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan focus-visible:ring-offset-2 cursor-pointer ${cardRing}`}
            >
              <SafeImage
                src={item.photo}
                alt={item.title}
                fallbackLabel={item.category || 'Galeri'}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ocean/92 via-ocean/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <div className="text-xs font-semibold text-gold">{item.category}</div>
                <h3 className="font-heading font-bold text-sm leading-snug mt-0.5">
                  {item.title}
                </h3>
              </div>
            </button>
          ))}
        </StaggerGrid>
      </div>
    </RevealSection>
  );
};
