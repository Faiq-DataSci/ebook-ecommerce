interface SawWeightSummaryBarProps {
  isBulkEditing: boolean;
  isWeightValid: boolean;
  validationErrorsCount: number;
  activeCount: number;
  totalWeight: number;
  weightDiff: number;
  canSave: boolean;
  isSaving: boolean;
  onEnterBulkEdit: () => void;
  onAddCriterion: () => void;
  onSaveViewWeights: () => void;
  onReloadWeights: () => void;
  onDistributeEvenly: () => void;
  onSaveBulk: () => void;
  onCancelBulkEdit: () => void;
}

export function SawWeightSummaryBar({
  isBulkEditing,
  isWeightValid,
  validationErrorsCount,
  activeCount,
  totalWeight,
  weightDiff,
  canSave,
  isSaving,
  onEnterBulkEdit,
  onAddCriterion,
  onSaveViewWeights,
  onReloadWeights,
  onDistributeEvenly,
  onSaveBulk,
  onCancelBulkEdit,
}: SawWeightSummaryBarProps) {
  const isAllValid = isWeightValid && validationErrorsCount === 0;

  return (
    <div
      className="spk-weight-summer-card"
      style={{
        padding: '16px 20px',
        backgroundColor: isAllValid ? '#E6FCF5' : '#FFF5F5',
        border: '2.5px solid var(--nb-black)',
        boxShadow: '3px 3px 0 var(--nb-black)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            backgroundColor: isAllValid ? 'var(--nb-green)' : 'var(--nb-pink)',
            color: isAllValid ? 'var(--nb-black)' : 'var(--nb-white)',
            border: '2px solid var(--nb-black)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-mono)',
            fontSize: '18px',
            fontWeight: 900,
            flexShrink: 0,
          }}
        >
          {isAllValid ? '✔' : '✕'}
        </div>

        <div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '14px', fontWeight: 800 }}>
            {isAllValid
              ? `Total Bobot: 100% (${activeCount} kriteria aktif, siap disimpan)`
              : `Total Bobot: ${Math.round(totalWeight * 100)}% (${
                  weightDiff > 0
                    ? `kurang ${Math.round(weightDiff * 100)}%`
                    : weightDiff < 0
                      ? `lebih ${Math.round(Math.abs(weightDiff) * 100)}%`
                      : 'periksa isian kriteria'
                })`}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--nb-text-muted)', marginTop: '2px' }}>
            {isBulkEditing
              ? 'Mode ubah semua aktif: atur nama, data yang dinilai, aturan nilai, bobot, atau tambah/hapus kriteria sekaligus.'
              : 'Pastikan total bobot kriteria aktif pas 100% (1,00). Klik "Ubah Semua" untuk mengatur banyak kriteria sekaligus.'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        {!isBulkEditing ? (
          <>
            <button
              type="button"
              className="tf-action-btn"
              style={{
                backgroundColor: 'var(--nb-lavender)',
                color: 'var(--nb-black)',
                minHeight: '38px',
                padding: '0 14px',
              }}
              onClick={onEnterBulkEdit}
              title="Ubah semua kriteria dan bobot sekaligus di dalam tabel"
            >
              <span>Ubah Semua</span>
            </button>

            <button
              type="button"
              className="tf-action-btn"
              style={{
                backgroundColor: 'var(--nb-white)',
                minHeight: '38px',
                padding: '0 14px',
              }}
              onClick={onAddCriterion}
              title="Tambah faktor penilaian baru"
            >
              <span>+ Tambah Kriteria</span>
            </button>

            <button
              type="button"
              className="tf-action-btn"
              style={{
                backgroundColor: canSave ? 'var(--nb-yellow)' : 'var(--nb-paper)',
                cursor: canSave ? 'pointer' : 'not-allowed',
                opacity: canSave ? 1 : 0.6,
                minHeight: '38px',
                padding: '0 16px',
              }}
              disabled={!canSave}
              onClick={onSaveViewWeights}
              title={
                canSave
                  ? 'Simpan pengaturan penilaian ke sistem'
                  : 'Total bobot kriteria aktif harus pas 100% (1,00)'
              }
            >
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>

            <button
              type="button"
              className="tf-action-btn"
              style={{ minHeight: '38px', padding: '0 14px' }}
              onClick={onReloadWeights}
              title="Muat ulang kriteria dan bobot terbaru dari server"
            >
              <span>Muat Ulang</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="tf-action-btn"
              style={{
                backgroundColor: 'var(--nb-white)',
                minHeight: '38px',
                padding: '0 14px',
              }}
              onClick={onAddCriterion}
              title="Tambah kriteria baru ke daftar"
            >
              <span>+ Tambah Kriteria</span>
            </button>

            <button
              type="button"
              className="tf-action-btn"
              style={{
                backgroundColor: 'var(--nb-paper)',
                minHeight: '38px',
                padding: '0 14px',
              }}
              onClick={onDistributeEvenly}
              disabled={activeCount === 0}
              title="Bagi rata bobot 100% ke semua kriteria aktif"
            >
              <span>Bagi Rata</span>
            </button>

            <button
              type="button"
              className="tf-action-btn"
              style={{
                backgroundColor: canSave ? 'var(--nb-yellow)' : 'var(--nb-paper)',
                cursor: canSave ? 'pointer' : 'not-allowed',
                opacity: canSave ? 1 : 0.6,
                minHeight: '38px',
                padding: '0 16px',
              }}
              disabled={!canSave}
              onClick={onSaveBulk}
              title={
                canSave
                  ? 'Simpan semua perubahan kriteria dan bobot'
                  : 'Lengkapi semua kriteria dan pastikan total bobot aktif pas 100%'
              }
            >
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Semua'}</span>
            </button>

            <button
              type="button"
              className="tf-action-btn"
              style={{ minHeight: '38px', padding: '0 14px' }}
              onClick={onCancelBulkEdit}
              title="Batalkan perubahan dan kembali"
            >
              <span>Batal</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
