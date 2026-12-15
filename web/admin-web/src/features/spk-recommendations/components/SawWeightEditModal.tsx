import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AdminDialog, AdminDialogTitle } from '../../../shared/components/ui'
import {
  sawWeightSchema,
  type SawWeightFormValues,
} from '../../../shared/schemas/adminForms.schema'
import {
  SAW_CRITERION_FIELD_OPTIONS,
  type SawCriterionAdminRecord,
} from '../types/spk.types'

interface SawWeightEditModalProps {
  criterion: SawCriterionAdminRecord | null
  onClose: () => void
  onUpdateCriterionWeight: (id: string, newWeight: number) => void
}

export function SawWeightEditModal({
  criterion,
  onClose,
  onUpdateCriterionWeight,
}: SawWeightEditModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SawWeightFormValues>({
    resolver: zodResolver(sawWeightSchema),
    mode: 'onChange',
    values: {
      weight: criterion ? criterion.weight.toFixed(2) : '0.40',
    },
  })

  if (!criterion) return null

  const fieldLabel =
    SAW_CRITERION_FIELD_OPTIONS.find((opt) => opt.value === criterion.field)
      ?.label ?? criterion.field

  const handleSave = (values: SawWeightFormValues) => {
    const parsed = Number.parseFloat(values.weight.replace(',', '.'))
    onUpdateCriterionWeight(criterion.id, Number(parsed.toFixed(2)))
    onClose()
  }

  return (
    <AdminDialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
      overlayClassName="tf-modal-overlay"
      contentClassName="tf-modal-content"
      contentStyle={{ maxWidth: '520px' }}
      accessibleDescription="Ubah nilai bobot kriteria penilaian SAW sementara sebelum disimpan."
    >
      <div className="tf-modal-header">
        <AdminDialogTitle className="tf-modal-title">
          Ubah Bobot: {criterion.name}
        </AdminDialogTitle>
        <button
          type="button"
          className="tf-action-btn"
          style={{ height: 32, padding: '0 10px', fontSize: 11 }}
          onClick={onClose}
        >
          Tutup
        </button>
      </div>

      <form onSubmit={handleSubmit(handleSave)} noValidate>
        <div className="tf-modal-body" style={{ gap: '16px' }}>
          <div
            style={{
              padding: '12px 14px',
              backgroundColor: 'var(--nb-paper)',
              border: '2px solid var(--nb-black)',
            }}
          >
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--nb-text-muted)',
              }}
            >
              ATURAN PENILAIAN
            </div>
            <div
              style={{
                fontSize: '13.5px',
                fontWeight: 800,
                marginTop: '2px',
              }}
            >
              {criterion.name} ({fieldLabel})
            </div>
            <div
              style={{
                fontSize: '12px',
                color: 'var(--nb-text-muted)',
                marginTop: '4px',
              }}
            >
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
              aria-invalid={Boolean(errors.weight)}
              aria-describedby={errors.weight ? 'weight-input-error' : undefined}
              {...register('weight')}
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
            {errors.weight?.message && (
              <div
                id="weight-input-error"
                role="alert"
                style={{
                  fontSize: '12px',
                  color: '#B42318',
                  fontWeight: 700,
                  marginTop: '6px',
                }}
              >
                {errors.weight.message}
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
            <strong>Catatan:</strong> Perubahan ini baru berlaku sementara. Klik
            &ldquo;Simpan Pengaturan&rdquo; setelah total semua bobot pas 100%
            (1,00) agar urutan rekomendasi di toko diperbarui.
          </div>
        </div>

        <div className="tf-modal-footer">
          <button
            type="submit"
            className="tf-action-btn"
            style={{
              backgroundColor: 'var(--nb-yellow)',
              minHeight: '38px',
              padding: '0 20px',
            }}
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
      </form>
    </AdminDialog>
  )
}
