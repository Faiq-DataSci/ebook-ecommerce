import { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrisQrCodeProps {
  value: string;
  size?: number;
  margin?: number;
  label?: string;
}

interface QrVectorGeometry {
  viewBoxSize: number;
  pathData: string;
}

function buildQrPath(data: Uint8Array, size: number, margin: number): string {
  const segments: string[] = [];
  let moveBy = 0;
  let newRow = false;
  let lineLength = 0;

  for (let i = 0; i < data.length; i += 1) {
    const col = i % size;
    const row = Math.floor(i / size);

    if (col === 0 && !newRow) {
      newRow = true;
    }

    if (data[i]) {
      lineLength += 1;

      if (!(i > 0 && col > 0 && data[i - 1])) {
        if (newRow) {
          segments.push(`M${col + margin} ${0.5 + row + margin}`);
        } else {
          segments.push(`m${moveBy} 0`);
        }
        moveBy = 0;
        newRow = false;
      }

      if (!(col + 1 < size && data[i + 1])) {
        segments.push(`h${lineLength}`);
        lineLength = 0;
      }
    } else {
      moveBy += 1;
    }
  }

  return segments.join('');
}

export function QrisQrCode({
  value,
  size = 224,
  margin = 4,
  label = 'Kode QRIS Pembayaran',
}: QrisQrCodeProps) {
  const geometry = useMemo<QrVectorGeometry | null>(() => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      const qr = QRCode.create(trimmed, { errorCorrectionLevel: 'M' });
      const moduleCount = qr.modules.size;
      const viewBoxSize = moduleCount + margin * 2;
      const pathData = buildQrPath(qr.modules.data, moduleCount, margin);
      return { viewBoxSize, pathData };
    } catch {
      return null;
    }
  }, [value, margin]);

  if (!geometry) {
    return (
      <div
        role="img"
        aria-label="Kode QRIS belum tersedia"
        style={{
          width: '100%',
          maxWidth: `${size}px`,
          aspectRatio: '1 / 1',
          backgroundColor: 'var(--nb-paper)',
          border: '2px dashed var(--nb-black)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          textAlign: 'center',
        }}
      >
        <span className="nb-mono" style={{ fontSize: '0.75rem' }}>
          Kode QRIS belum tersedia
        </span>
      </div>
    );
  }

  return (
    <div className="nb-qris-frame" style={{ maxWidth: `${size + 24}px` }}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={label}
        viewBox={`0 0 ${geometry.viewBoxSize} ${geometry.viewBoxSize}`}
        shapeRendering="crispEdges"
        className="nb-qris-svg"
        width={size}
        height={size}
      >
        <title>{label}</title>
        <rect
          width={geometry.viewBoxSize}
          height={geometry.viewBoxSize}
          fill="#FFFFFF"
        />
        <path d={geometry.pathData} stroke="#000000" strokeWidth={1} />
      </svg>
    </div>
  );
}
