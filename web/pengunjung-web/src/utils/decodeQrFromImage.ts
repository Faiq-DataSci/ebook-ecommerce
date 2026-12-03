import jsQR from 'jsqr';

interface CropRegion {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  targetMaxDim: number;
}

function tryDecodeCanvas(
  img: HTMLImageElement,
  region: CropRegion,
): string | null {
  const scale = Math.min(1, region.targetMaxDim / Math.max(region.sw, region.sh));
  const width = Math.max(1, Math.round(region.sw * scale));
  const height = Math.max(1, Math.round(region.sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(
    img,
    region.sx,
    region.sy,
    region.sw,
    region.sh,
    0,
    0,
    width,
    height,
  );

  const imageData = ctx.getImageData(0, 0, width, height);
  const decoded = jsQR(imageData.data, width, height, {
    inversionAttempts: 'attemptBoth',
  });
  return decoded?.data?.trim() || null;
}

/**
 * Membaca string QRIS dari berkas gambar/foto kamera HP menggunakan multi-pass crop & skala
 * agar foto layar laptop tetap terbaca akurat tanpa membutuhkan HTTPS kamera live.
 */
export async function decodeQrFromImageFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca gambar yang dipilih.'));
      el.src = objectUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (w === 0 || h === 0) return null;

    // Pass 1: gambar utuh resolusi sedang, Pass 2: resolusi tinggi, Pass 3 & 4: crop tengah (foto layar)
    const regions: CropRegion[] = [
      { sx: 0, sy: 0, sw: w, sh: h, targetMaxDim: 900 },
      { sx: 0, sy: 0, sw: w, sh: h, targetMaxDim: 1500 },
      {
        sx: Math.round(w * 0.15),
        sy: Math.round(h * 0.15),
        sw: Math.round(w * 0.7),
        sh: Math.round(h * 0.7),
        targetMaxDim: 900,
      },
      {
        sx: Math.round(w * 0.25),
        sy: Math.round(h * 0.25),
        sw: Math.round(w * 0.5),
        sh: Math.round(h * 0.5),
        targetMaxDim: 800,
      },
    ];

    for (const region of regions) {
      const result = tryDecodeCanvas(img, region);
      if (result) return result;
    }

    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function decodeQrFromVideoFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): string | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const maxDim = 720;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  const width = Math.max(1, Math.round(vw * scale));
  const height = Math.max(1, Math.round(vh * scale));

  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const decoded = jsQR(imageData.data, width, height, {
    inversionAttempts: 'dontInvert',
  });
  return decoded?.data?.trim() || null;
}
