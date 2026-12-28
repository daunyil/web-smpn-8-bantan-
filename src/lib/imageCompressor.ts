export interface CompressImageOptions {
  maxWidth?: number;
  quality?: number;
  skipBelowBytes?: number;
}

export const DEFAULT_IMAGE_MAX_WIDTH = 1280;
export const DEFAULT_IMAGE_QUALITY = 0.82;
export const DEFAULT_SKIP_COMPRESS_BYTES = 180 * 1024; // 180 KB

const NON_COMPRESSIBLE_IMAGE_TYPES = new Set(['image/svg+xml', 'image/gif']);

export function shouldSkipImageCompression(
  file: { type: string; size: number },
  skipBelowBytes = DEFAULT_SKIP_COMPRESS_BYTES
): boolean {
  const mime = (file.type || '').toLowerCase();
  if (!mime.startsWith('image/')) return true;
  if (NON_COMPRESSIBLE_IMAGE_TYPES.has(mime)) return true;
  if (file.size <= 0 || file.size < skipBelowBytes) return true;
  return false;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxWidth = DEFAULT_IMAGE_MAX_WIDTH
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 1, height: 1 };
  }
  if (width <= maxWidth) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const ratio = maxWidth / width;
  return {
    width: Math.round(maxWidth),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function replaceExtension(fileName: string, nextExt: string): string {
  const base = fileName.replace(/\.[^.]+$/, '') || 'foto';
  return `${base}.${nextExt}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Mengompres foto kamera HP (5–10 MB) di sisi browser menggunakan HTML5 Canvas
 * menjadi WebP/JPEG ringan (< 1 detik) tanpa perlu backend atau kuota eksternal.
 */
export async function compressImageFile(
  file: File,
  opts: CompressImageOptions = {}
): Promise<File> {
  const maxWidth = opts.maxWidth ?? DEFAULT_IMAGE_MAX_WIDTH;
  const quality = opts.quality ?? DEFAULT_IMAGE_QUALITY;
  const skipBelowBytes = opts.skipBelowBytes ?? DEFAULT_SKIP_COMPRESS_BYTES;

  if (shouldSkipImageCompression(file, skipBelowBytes)) {
    return file;
  }
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const { width, height } = computeScaledDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxWidth);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    // Utamakan WebP karena jauh lebih ringan, fallback ke JPEG jika tidak didukung.
    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], replaceExtension(file.name, ext), {
      type: blob.type,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
