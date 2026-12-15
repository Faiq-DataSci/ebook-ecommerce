import { useState } from 'react';
import {
  SAW_CRITERION_FIELD_OPTIONS,
  type SawCriterionAdminRecord,
} from '../types/spk.types';

interface SawWeightEditModalProps {
  criterion: SawCriterionAdminRecord | null;
  onClose: () => void;
  onUpdateCriterionWeight: (id: string, newWeight: number) => void;
}

export function SawWeightEditModal({
  criterion,
  onClose,
  onUpdateCriterionWeight,
}: SawWeightEditModalProps) {
  const [weightInput, setWeightInput] = useState<string>(
    criterion ? criterion.weight.toFixed(2) : '0.40',
  );
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!criterion) return null;

  const fieldLabel =
    SAW_CRITERION_FIELD_OPTIONS.find((opt) => opt.value === criterion.field)?.label ??
    criterion.field;

  const handleSave = () => {
    const parsed = parseFloat(weightInput);
    if (isNaN(parsed) || parsed <= 0 || parsed > 1.0) {
      setErrorMsg('Isi bobot dengan angka antara 0,01 sampai 1,00.');
      return;
    }
    onUpdateCriterionWeight(criterion.id, Number(parsed.toFixed(2)));
    onClose();
  };

  return (
    <div className="tf-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="tf-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
        <div className="tf-modal-header">
          <span className="tf-modal-title">Ubah Bobot: {criterion.name}</span>
          <button
            type="button"
            className="tf-action-btn"
            style={{ height: 32, padding: '0 10px', fontSize: 11 }}
            onClick={onClose}
          >
            Tutup
          </button>
        </div>

        <div className="tf-modal-body" style={{ gap: '16px' }}>
          <div
            style={{
              padding: '12px 14px',
              backgroundColor: 'var(--nb-paper)',
              border: '2px solid var(--nb-black)',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--nb-text-muted)' }}>
              ATURAN PENILAIAN
            </div>
            <div style={{ fontSize: '13.5px', fontWeight: 800, marginTop: '2px' }}>
              {criterion.name} ({fieldLabel})
            </div>
            <div style={{ fontSize: '12px', color: 'var(--nb-text-muted)', marginTop: '4px' }}>
              {criterion.type === 'COST'
                ? 'Semakin rendah angkanya (misalnya harga lebih terjangkau), semakin tinggi nilainya.'
                : 'Semakin tinggi angkanya (misalnya rating atau penjualan lebih tinggi), semakin besar nilainya.'}
            </div>
          </div>

          <div>
            <label
              htmlFor="weight-input"
              style={{
                display: 'block',
                fontFamily: 'var(--font-heading)',
                fontSize: '12.5px',
                fontWeight: 800,
                marginBottom: '6px',
              }}
            >
              Nilai Bobot (isi 0,01 sampai 1,00, contoh 0,40 = 40%):
            </label>
            <input
              id="weight-input"
              type="number"
              step="0.05"
              min="0.01"
              max="1.00"
              value={weightInput}
              onChange={(e) => {
                setWeightInput(e.target.value);
                setErrorMsg('');
              }}
              style={{
                width: '100%',
                height: '42px',
                padding: '0 12px',
                border: '2px solid var(--nb-black)',
                boxShadow: '2px 2px 0 var(--nb-black)',
                fontFamily: 'var(--font-mono)',
                fontSize: '16px',
                fontWeight: 800,
                backgroundColor: 'var(--nb-white)',
              }}
            />
            {errorMsg && (
              <div style={{ fontSize: '12px', color: 'var(--nb-pink)', fontWeight: 700, marginTop: '4px' }}>
                {errorMsg}
              </div>
            )}
          </div>

          <div
            style={{
              padding: '10px 12px',
              backgroundColor: '#FFF9DB',
              border: '1.5px solid var(--nb-black)',
              fontSize: '11.5px',
              lineHeight: 1.45,
            }}
          >
            <strong>Catatan:</strong> Perubahan ini baru berlaku sementara. Klik &ldquo;Simpan Pengaturan&rdquo; setelah total semua bobot pas 100% (1,00) agar urutan rekomendasi di toko diperbarui.
          </div>
        </div>

        <div className="tf-modal-footer">
          <button
            type="button"
            className="tf-action-btn"
            style={{ backgroundColor: 'var(--nb-yellow)', minHeight: '38px', padding: '0 20px' }}
            onClick={handleSave}
          >
            <span>Terapkan Sementara</span>
          </button>
          <button
            type="button"
            className="tf-action-btn"
            style={{ minHeight: '38px', padding: '0 16px' }}
            onClick={onClose}
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
