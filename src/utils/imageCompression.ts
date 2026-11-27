const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_ORIGINAL_FILE_BYTES = 15 * 1024 * 1024; // Allow up to 15MB source before compression
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // Enforce <= 5MB after compression

export interface CompressedImageResult {
  file: File;
  previewUrl: string;
  originalSize: number;
  compressedSize: number;
}

export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }

  if (file.size > MAX_ORIGINAL_FILE_BYTES) {
    throw new Error('Ukuran file sumber terlalu besar (maksimal 15 MB sebelum kompresi).');
  }

  const imageBitmap = await loadImage(file);
  const maxWidth = 1800;
  const maxHeight = 1350;
  let { width, height } = imageBitmap;

  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal memproses gambar di browser.');
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);

  // Prefer WebP for optimal size; fallback to JPEG
  let outputType = 'image/webp';
  let quality = 0.84;
  let blob = await canvasToBlob(canvas, outputType, quality);

  if (!blob || blob.type !== 'image/webp') {
    outputType = 'image/jpeg';
    blob = await canvasToBlob(canvas, outputType, quality);
  }

  // Iteratively reduce quality if still above 5 MB
  while (blob && blob.size > MAX_UPLOAD_BYTES && quality > 0.45) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, outputType, quality);
  }

  if (!blob) {
    throw new Error('Kompresi gambar gagal.');
  }

  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Ukuran foto setelah kompresi masih melebihi 5 MB.');
  }

  const ext = outputType === 'image/webp' ? 'webp' : 'jpg';
  const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-');
  const compressedFile = new File([blob], `${baseName}.${ext}`, { type: outputType });
  const previewUrl = URL.createObjectURL(compressedFile);

  return {
    file: compressedFile,
    previewUrl,
    originalSize: file.size,
    compressedSize: compressedFile.size,
  };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('File gambar tidak valid atau rusak.'));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}
