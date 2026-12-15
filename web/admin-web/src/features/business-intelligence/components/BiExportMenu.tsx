import {
  AdminExportMenu,
  type AdminExportMenuItem,
} from '../../../shared/components/ui'

export type BiExportFormat = 'csv' | 'json' | 'xlsx' | 'pdf'

interface BiExportMenuProps {
  isExporting: boolean
  disabled?: boolean
  onExport: (format: BiExportFormat) => void
}

const BI_EXPORT_ITEMS: AdminExportMenuItem[] = [
  {
    id: 'csv',
    label: 'CSV',
    tag: 'Utama',
    tagAccent: true,
    description: 'Untuk dibuka di Excel atau Google Sheets.',
  },
  {
    id: 'xlsx',
    label: 'Excel (.xlsx)',
    tag: 'Multi-Sheet',
    description: 'KPI, eksplorasi OLAP, funnel, dan dampak SAW.',
  },
  {
    id: 'pdf',
    label: 'PDF (.pdf)',
    tag: 'Siap Cetak',
    description: 'Laporan ringkas siap cetak atau arsip rapat.',
  },
  {
    id: 'json',
    label: 'JSON',
    tag: 'Sekunder',
    description: 'Data mentah untuk integrasi sistem lain.',
  },
]

export function BiExportMenu({
  isExporting,
  disabled = false,
  onExport,
}: BiExportMenuProps) {
  return (
    <AdminExportMenu
      label="Unduh Laporan"
      busyLabel="Menyiapkan Berkas..."
      menuAriaLabel="Pilih format unduhan laporan Business Intelligence"
      isExporting={isExporting}
      disabled={disabled}
      disabledReason="Tunggu data selesai dimuat sebelum mengunduh laporan"
      triggerClassName="nb-btn bi-btn is-compact"
      items={BI_EXPORT_ITEMS}
      onSelect={(id) => onExport(id as BiExportFormat)}
    />
  )
}
