import { useState } from 'react';
import { CatalogKpiGrid, EmptyState } from '../../../shared/components/ui';
import type {
  SawLiveMatrixCandidate,
  SawMatrixAuditData,
} from '../types/spk.types';
import { formatRawCriterionValue } from '../utils/sawMatrixFormatters';
import { SawCalculationWalkthroughPanel } from './matrix/SawCalculationWalkthroughPanel';
import { SawDecisionAndNormTables } from './matrix/SawDecisionAndNormTables';
import { SawWeightedAndRankingTables } from './matrix/SawWeightedAndRankingTables';

interface SawLiveMatrixAuditorProps {
  auditData: SawMatrixAuditData;
  onRefreshMatrix: () => void;
  isLoading: boolean;
}

export function SawLiveMatrixAuditor({
  auditData,
  onRefreshMatrix,
  isLoading,
}: SawLiveMatrixAuditorProps) {
  const { criteria, candidates, extremeValues } = auditData;

  const candidateCodeMap = new Map<string, string>(
    candidates.map((cand, idx) => [cand.id, `A${idx + 1}`]),
  );

  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(
    candidates[0]?.id ?? '',
  );

  const selectedCandidate: SawLiveMatrixCandidate | undefined =
    candidates.find((c) => c.id === selectedCandidateId) ?? candidates[0];

  const topScore = candidates[0]?.finalScore ?? 0;

  return (
    <div className="saw-auditor">
      <section className="saw-header-card" aria-label="Ringkasan Peringkat Rekomendasi">
        <div className="saw-header-copy">
          <div className="saw-badge-row">
            <span className="saw-badge is-lavender">PERINGKAT REKOMENDASI</span>
            {auditData.dataSource === 'BACKEND_LIVE' && (
              <span className="saw-badge is-green">DATA LANGSUNG</span>
            )}
            {auditData.dataSource === 'BACKEND_EMPTY' && (
              <span className="saw-badge">BELUM ADA DATA</span>
            )}
            {auditData.dataSource === 'SIMULATION_FALLBACK' && (
              <span className="saw-badge is-yellow">DATA SIMULASI</span>
            )}
          </div>

          <h2 className="saw-header-title">
            Peringkat Rekomendasi &amp; Rincian Perhitungan
          </h2>
          <p className="saw-header-desc">
            {auditData.sourceMessage ||
              'Lihat urutan buku yang direkomendasikan sistem beserta rincian langkah penilaiannya (metode SAW).'}
          </p>
          <span className="saw-header-meta">
            Terakhir dihitung: {auditData.calculatedAt} · Total buku dinilai:{' '}
            {auditData.totalAlternatives} e-book
          </span>
        </div>

        <button
          type="button"
          className="tf-action-btn nb-btn"
          style={{ backgroundColor: 'var(--nb-paper)', minHeight: '42px', padding: '0 16px' }}
          onClick={onRefreshMatrix}
          disabled={isLoading}
        >
          <span>{isLoading ? 'Menghitung...' : 'Hitung Ulang'}</span>
        </button>
      </section>

      {candidates.length === 0 && (
        <EmptyState
          title="Belum ada e-book aktif untuk dinilai"
          description="Tambahkan dan aktifkan minimal satu e-book di menu Katalog agar sistem bisa menyusun peringkat rekomendasinya."
          actionLabel="Hitung Ulang"
          onAction={onRefreshMatrix}
        />
      )}

      {candidates.length > 0 && (
        <>
          <CatalogKpiGrid
            ariaLabel="Ringkasan Peringkat Rekomendasi"
            items={[
              {
                id: 'saw-alt',
                label: 'Buku Dinilai',
                value: auditData.totalAlternatives,
                numericValue: auditData.totalAlternatives,
                numericFormat: 'number',
                unit: 'buku',
                subtext: 'E-book aktif di toko',
                tone: 'lavender',
              },
              {
                id: 'saw-crit',
                label: 'Kriteria Dipakai',
                value: auditData.activeCriteriaCount,
                numericValue: auditData.activeCriteriaCount,
                numericFormat: 'number',
                unit: 'kriteria',
                subtext: criteria.map((c) => c.name).join(', '),
                tone: 'yellow',
              },
              {
                id: 'saw-weight',
                label: 'Total Bobot',
                value: `${Math.round(auditData.totalWeight * 100)}%`,
                numericValue: Math.round(auditData.totalWeight * 100),
                numericFormat: 'number',
                unit: '%',
                subtext: auditData.isWeightValid
                  ? 'Sudah pas 100%'
                  : 'Belum pas 100%',
                tone: 'green',
              },
              {
                id: 'saw-top',
                label: 'Skor Tertinggi',
                value: topScore.toFixed(4),
                numericValue: topScore,
                numericFormat: 'score',
                subtext: candidates[0]
                  ? `${candidateCodeMap.get(candidates[0].id)} · ${candidates[0].title.slice(0, 26)}...`
                  : '-',
                tone: 'blue',
              },
            ]}
          />

          <section aria-label="Ringkasan Kriteria dan Nilai Terbaik">
            <div className="saw-criteria-ref-grid">
              {criteria.map((c) => {
                const ext = extremeValues[c.id];
                const extremeVal = c.type === 'COST' ? ext?.min ?? 0 : ext?.max ?? 0;
                const extremeLabel = c.type === 'COST' ? 'Terendah' : 'Tertinggi';

                return (
                  <article key={c.id} className="saw-criteria-ref-card">
                    <div className="saw-criteria-ref-top">
                      <span className="saw-criteria-code">{c.id}</span>
                      <span className={`saw-badge ${c.type === 'COST' ? 'is-pink' : 'is-green'}`}>
                        {c.type === 'COST' ? 'Makin Rendah Baik' : 'Makin Tinggi Baik'}
                      </span>
                    </div>
                    <div className="saw-criteria-name">{c.name}</div>
                    <div className="saw-criteria-stats">
                      <span>Bobot: {Math.round(c.weight * 100)}%</span>
                      <span>
                        {extremeLabel}: {formatRawCriterionValue(c, extremeVal)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <SawDecisionAndNormTables
            criteria={criteria}
            candidates={candidates}
            extremeValues={extremeValues}
            candidateCodeMap={candidateCodeMap}
          />

          <SawCalculationWalkthroughPanel
            criteria={criteria}
            candidates={candidates}
            selectedCandidate={selectedCandidate}
            totalWeight={auditData.totalWeight}
            extremeValues={extremeValues}
            candidateCodeMap={candidateCodeMap}
            onSelectCandidate={setSelectedCandidateId}
          />

          <SawWeightedAndRankingTables
            criteria={criteria}
            candidates={candidates}
            topScore={topScore}
            candidateCodeMap={candidateCodeMap}
          />
        </>
      )}
    </div>
  );
}
