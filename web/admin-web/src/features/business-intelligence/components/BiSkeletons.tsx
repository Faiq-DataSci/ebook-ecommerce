/**
 * Placeholder skeleton untuk status memuat modul Business Intelligence.
 * Bentuknya meniru struktur konten akhir (grid KPI, panel, tabel, grafik)
 * agar tinggi halaman tidak berubah drastis saat data selesai dimuat.
 */

const CHART_BAR_HEIGHTS = [38, 62, 50, 74, 44, 68, 56, 80]

export function BiChartSkeleton({ ariaLabel }: { ariaLabel: string }) {
  return (
    <div className="bi-skel-chart" role="status" aria-label={ariaLabel}>
      <div className="bi-skel-bars" aria-hidden="true">
        {CHART_BAR_HEIGHTS.map((heightPct, idx) => (
          <span key={idx} className="bi-skel-bar" style={{ height: `${heightPct}%` }} />
        ))}
      </div>
    </div>
  )
}

export function BiKpiSkeleton({ ariaLabel }: { ariaLabel: string }) {
  return (
    <div
      role="status"
      aria-label={ariaLabel}
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <section className="bi-kpi-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((idx) => (
          <article key={idx} className="bi-kpi-card bi-skel-card">
            <span className="bi-skel-line" style={{ width: '58%' }} />
            <span className="bi-skel-value" />
            <span className="bi-skel-line" style={{ width: '88%' }} />
            <span className="bi-skel-line" style={{ width: '66%' }} />
          </article>
        ))}
      </section>

      <div className="bi-status-grid" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div key={idx} className="bi-mini-stat">
            <span className="bi-skel-line" style={{ width: '72%' }} />
            <span className="bi-skel-line" style={{ width: '48%', height: 16 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

interface BiPanelSkeletonProps {
  ariaLabel: string
  variant?: 'chart' | 'table'
}

export function BiPanelSkeleton({ ariaLabel, variant = 'chart' }: BiPanelSkeletonProps) {
  return (
    <section className="bi-panel bi-skeleton" role="status" aria-label={ariaLabel}>
      <div className="bi-panel-header" aria-hidden="true">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
          <span className="bi-skel-line" style={{ width: '40%', height: 16 }} />
          <span className="bi-skel-line" style={{ width: '74%' }} />
        </div>
        <span className="bi-skel-line" style={{ width: 104, height: 34 }} />
      </div>

      {variant === 'chart' ? (
        <BiChartSkeleton ariaLabel={ariaLabel} />
      ) : (
        <div
          className="bi-skel-table"
          aria-hidden="true"
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
            <span key={idx} className="bi-skel-line" style={{ height: 16 }} />
          ))}
        </div>
      )}
    </section>
  )
}

export function BiTwoPanelSkeleton({ ariaLabel }: { ariaLabel: string }) {
  return (
    <div className="bi-two-col">
      <BiPanelSkeleton ariaLabel={`${ariaLabel} (kolom kiri)`} variant="table" />
      <BiPanelSkeleton ariaLabel={`${ariaLabel} (kolom kanan)`} variant="table" />
    </div>
  )
}

export function BiInsightsSkeleton({ ariaLabel }: { ariaLabel: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <BiPanelSkeleton ariaLabel={`${ariaLabel} (perkiraan penjualan)`} />
      <BiPanelSkeleton ariaLabel={`${ariaLabel} (kelompok pelanggan)`} variant="table" />
    </div>
  )
}

export function BiWarehouseSkeleton({ ariaLabel }: { ariaLabel: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <BiPanelSkeleton ariaLabel={`${ariaLabel} (kondisi pusat data)`} variant="table" />
      <BiPanelSkeleton ariaLabel={`${ariaLabel} (riwayat pembaruan)`} variant="table" />
    </div>
  )
}
