import { useEffect } from 'react';
import { Award, CheckCircle2, X } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatCurrency';
import type {
  SawCalculationStep,
  SawRecommendationItem,
} from '../types/recommendation.types';

interface SawCalculationDetailModalProps {
  item: SawRecommendationItem | null;
  onClose: () => void;
}

const BAR_TONES = [
  'var(--nb-yellow)',
  'var(--nb-green)',
  'var(--nb-blue)',
  'var(--nb-lavender)',
  'var(--nb-orange)',
];

function formatFactorLabel(step: SawCalculationStep): {
  title: string;
  valueText: string;
  hint: string;
} {
  const key = `${step.field} ${step.criterionName}`.toLowerCase();
  if (key.includes('price') || key.includes('harga')) {
    return {
      title: 'Kesesuaian Harga',
      valueText: formatCurrency(step.rawValue),
      hint: 'Semakin terjangkau dibanding e-book sejenis, nilainya makin tinggi.',
    };
  }
  if (key.includes('rating') || key.includes('ulasan')) {
    return {
      title: 'Rating Pembaca',
      valueText: `${Number(step.rawValue).toFixed(1)} / 5.0`,
      hint: 'Berdasarkan penilaian rata-rata pembaca di BUKU KITA.',
    };
  }
  if (key.includes('sales') || key.includes('jual') || key.includes('populer')) {
    return {
      title: 'Popularitas Pembeli',
      valueText: `${step.rawValue} terjual`,
      hint: 'Tingginya minat pembaca yang telah membeli judul ini.',
    };
  }
  if (key.includes('page') || key.includes('halaman')) {
    return {
      title: 'Kelengkapan Materi',
      valueText: `${step.rawValue} halaman`,
      hint: 'Cakupan kedalaman pembahasan pada berkas e-book.',
    };
  }
  return {
    title: step.criterionName || 'Faktor Penilaian',
    valueText: String(step.rawValue),
    hint: 'Salah satu aspek penilaian kualitas e-book di toko ini.',
  };
}

export function SawCalculationDetailModal({
  item,
  onClose,
}: SawCalculationDetailModalProps) {
  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '14px',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rec-why-modal-title"
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--nb-white)',
          border: '3px solid var(--nb-black)',
          boxShadow: '8px 8px 0 var(--nb-black)',
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '14px 18px',
            backgroundColor: 'var(--nb-yellow)',
            borderBottom: '3px solid var(--nb-black)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Award size={20} strokeWidth={2.5} aria-hidden="true" />
            <h2
              id="rec-why-modal-title"
              className="nb-h3"
              style={{ margin: 0, fontSize: '1.0625rem' }}
            >
              Kenapa E-Book Ini Direkomendasikan?
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog penjelasan rekomendasi"
            style={{
              width: '44px',
              height: '44px',
              backgroundColor: 'var(--nb-white)',
              border: '2px solid var(--nb-black)',
              boxShadow: '2px 2px 0 var(--nb-black)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div
          style={{
            padding: '16px 18px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {/* Ringkasan Buku */}
          <div
            style={{
              padding: '12px 14px',
              backgroundColor: 'var(--nb-paper)',
              border: '2px solid var(--nb-black)',
              boxShadow: '2px 2px 0 var(--nb-black)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <p className="nb-label" style={{ fontSize: '0.9375rem', margin: 0 }}>
                {item.title}
              </p>
              <p className="nb-body-sm" style={{ color: 'var(--nb-text-muted)', marginTop: '2px' }}>
                Penulis: {item.author}
              </p>
            </div>

            <span
              className="nb-mono"
              style={{
                padding: '4px 10px',
                backgroundColor: 'var(--nb-black)',
                color: 'var(--nb-yellow)',
                fontSize: '0.75rem',
                fontWeight: 800,
              }}
            >
              Peringkat #{item.rank}
            </span>
          </div>

          {/* Faktor Penilaian dalam Bahasa Sederhana */}
          <div className="nb-stack-3">
            {item.calculationSteps.map((step, idx) => {
              const info = formatFactorLabel(step);
              const pct = Math.max(8, Math.min(100, Math.round(step.normalizedValue * 100)));
              const barColor = BAR_TONES[idx % BAR_TONES.length];

              return (
                <div
                  key={step.criterionId}
                  style={{
                    padding: '10px 12px',
                    backgroundColor: 'var(--nb-white)',
                    border: '2px solid var(--nb-black)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span className="nb-label" style={{ fontSize: '0.84rem' }}>
                      {info.title}
                    </span>
                    <span className="nb-mono" style={{ fontSize: '0.8125rem', fontWeight: 800 }}>
                      {info.valueText}
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    style={{
                      height: '12px',
                      width: '100%',
                      backgroundColor: 'var(--nb-paper)',
                      border: '1.5px solid var(--nb-black)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        backgroundColor: barColor,
                        borderRight: pct < 100 ? '1.5px solid var(--nb-black)' : 'none',
                      }}
                    />
                  </div>

                  <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)', margin: 0 }}>
                    {info.hint}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            style={{
              padding: '10px 12px',
              backgroundColor: 'var(--nb-paper)',
              border: '2px solid var(--nb-black)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
            }}
          >
            <CheckCircle2 size={16} strokeWidth={2.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <p className="nb-body-sm" style={{ fontSize: '0.75rem', color: 'var(--nb-text-muted)', margin: 0 }}>
              Peringkat rekomendasi disusun secara objektif oleh sistem toko
              berdasarkan data terbaru agar Anda lebih mudah memilih e-book
              terbaik sesuai kebutuhan belajar.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '12px 18px',
            backgroundColor: 'var(--nb-paper)',
            borderTop: '2px solid var(--nb-black)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="nb-pressable"
            style={{
              minHeight: '44px',
              padding: '0 20px',
              backgroundColor: 'var(--nb-yellow)',
              border: '2px solid var(--nb-black)',
              boxShadow: '3px 3px 0 var(--nb-black)',
              fontFamily: 'var(--nb-font-heading)',
              fontSize: '0.84rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Mengerti &amp; Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
