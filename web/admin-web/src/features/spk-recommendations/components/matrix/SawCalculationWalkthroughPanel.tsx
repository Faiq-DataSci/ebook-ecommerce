import type {
  CriterionType,
  SawCriterionAdminRecord,
  SawLiveMatrixCandidate,
} from '../../types/spk.types';
import { formatRawNumberPlain } from '../../utils/sawMatrixFormatters';

interface SawCalculationWalkthroughPanelProps {
  criteria: SawCriterionAdminRecord[];
  candidates: SawLiveMatrixCandidate[];
  selectedCandidate: SawLiveMatrixCandidate | undefined;
  totalWeight: number;
  extremeValues: Record<string, { max: number; min: number; type: CriterionType }>;
  candidateCodeMap: Map<string, string>;
  onSelectCandidate: (candidateId: string) => void;
}

export function SawCalculationWalkthroughPanel({
  criteria,
  candidates,
  selectedCandidate,
  totalWeight,
  extremeValues,
  candidateCodeMap,
  onSelectCandidate,
}: SawCalculationWalkthroughPanelProps) {
  return (
    <section className="saw-calc-panel" aria-label="Rincian Cara Hitung Rekomendasi">
      <div className="saw-stage-head is-lavender">
        <div>
          <span className="saw-stage-kicker">TAHAP 3 · CARA HITUNG PER BUKU</span>
          <h3 className="saw-stage-title">
            Rincian Perhitungan Skor Rekomendasi
          </h3>
        </div>
        <span className="saw-stage-note">Langkah demi Langkah</span>
      </div>

      <div className="saw-calc-body">
        <div className="saw-formula-grid">
          <div className="saw-formula-card">
            <h4 className="saw-formula-title">1. Cara Membandingkan Nilai (Skala 0 sampai 1)</h4>
            <div className="saw-formula-box">
              <div>Makin tinggi makin baik : Nilai buku / Nilai tertinggi</div>
              <div>Makin rendah makin baik : Nilai terendah / Nilai buku</div>
            </div>
            <p className="saw-formula-note">
              Buku dengan angka terbaik pada suatu kriteria akan mendapat nilai penuh 1,0000.
            </p>
          </div>

          <div className="saw-formula-card">
            <h4 className="saw-formula-title">2. Cara Menghitung Skor Akhir</h4>
            <div className="saw-formula-box">
              <div>Skor Akhir = Jumlah dari (Bobot × Nilai perbandingan tiap kriteria)</div>
              <div>
                Skor ={' '}
                {criteria
                  .map((c) => `(${Math.round(c.weight * 100)}% × ${c.id})`)
                  .join(' + ')}
              </div>
            </div>
            <p className="saw-formula-note">
              Total bobot aktif saat ini:{' '}
              <strong className="font-mono-nb">{Math.round(totalWeight * 100)}%</strong>.
              Semakin tinggi skor akhirnya, semakin tinggi peringkat rekomendasi e-book.
            </p>
          </div>
        </div>

        {selectedCandidate && (
          <>
            <div className="saw-selector-section">
              <span className="saw-selector-label">
                Pilih E-Book untuk Melihat Rincian Hitungannya:
              </span>
              <div
                className="saw-selector-strip"
                role="tablist"
                aria-label="Pilih e-book"
              >
                {candidates.map((cand) => {
                  const code = candidateCodeMap.get(cand.id) ?? '-';
                  const isSelected = cand.id === selectedCandidate.id;
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      className={`saw-alt-btn nb-btn ${isSelected ? 'is-active' : ''}`}
                      onClick={() => onSelectCandidate(cand.id)}
                    >
                      <span className="saw-alt-btn-code">{code}</span>
                      <span>
                        Peringkat #{cand.rank} ·{' '}
                        {cand.title.length > 28
                          ? `${cand.title.slice(0, 28)}...`
                          : cand.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="saw-walkthrough-box" role="tabpanel">
              <div className="saw-walkthrough-head">
                <div>
                  <div className="saw-badge-row" style={{ marginBottom: 6 }}>
                    <span className="saw-alt-code">
                      {candidateCodeMap.get(selectedCandidate.id)}
                    </span>
                    <span className="saw-badge is-lavender">
                      Peringkat #{selectedCandidate.rank}
                    </span>
                    <span className="saw-badge">{selectedCandidate.categoryName}</span>
                  </div>
                  <h4 className="saw-walkthrough-book">{selectedCandidate.title}</h4>
                  <p className="saw-walkthrough-meta">
                    {selectedCandidate.author} · {selectedCandidate.priceFormatted}
                  </p>
                </div>

                <div className="saw-walkthrough-score-pill">
                  Skor Akhir = {selectedCandidate.finalScore.toFixed(4)}
                </div>
              </div>

              <div>
                <h5 className="saw-step-heading">
                  Langkah 1: Nilai Perbandingan per Kriteria
                </h5>
                <div className="saw-norm-steps-grid">
                  {criteria.map((c) => {
                    const raw = selectedCandidate.rawValues[c.id] ?? 0;
                    const norm = selectedCandidate.normalizedValues[c.id] ?? 0;
                    const ext = extremeValues[c.id];
                    const divVal = c.type === 'COST' ? ext?.min ?? 0 : ext?.max ?? 0;

                    const expression =
                      c.type === 'COST'
                        ? `${formatRawNumberPlain(c, divVal)} / ${formatRawNumberPlain(c, raw)}`
                        : `${formatRawNumberPlain(c, raw)} / ${formatRawNumberPlain(c, divVal)}`;

                    return (
                      <div key={c.id} className="saw-norm-step-card">
                        <div className="saw-norm-step-top">
                          <span className="saw-criteria-code">{c.id}</span>
                          <span
                            className={`saw-badge ${c.type === 'COST' ? 'is-pink' : 'is-green'}`}
                          >
                            {c.type === 'COST' ? 'Makin Rendah Baik' : 'Makin Tinggi Baik'}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{c.name}</div>
                        <div className="saw-norm-equation">
                          {c.id} = {expression}
                        </div>
                        <div className="saw-norm-result">
                          <span>Hasil Nilai:</span>
                          <span>{norm.toFixed(4)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h5 className="saw-step-heading">
                  Langkah 2: Perkalian Bobot &amp; Total Skor Akhir
                </h5>
                <div className="saw-v-equation-box">
                  <div className="saw-v-line">
                    <strong>Perkalian Bobot:</strong>{' '}
                    {criteria
                      .map((c) => {
                        const norm = selectedCandidate.normalizedValues[c.id] ?? 0;
                        return `(${c.weight.toFixed(2)} × ${norm.toFixed(4)})`;
                      })
                      .join(' + ')}
                  </div>

                  <div className="saw-v-line">
                    <strong>Hasil per Kriteria:</strong>{' '}
                    {criteria
                      .map((c) =>
                        (selectedCandidate.weightedContributions[c.id] ?? 0).toFixed(4),
                      )
                      .join(' + ')}
                  </div>

                  <div>
                    <span className="saw-v-total-line">
                      <span>
                        Skor Akhir ({candidateCodeMap.get(selectedCandidate.id)}) ={' '}
                        {selectedCandidate.finalScore.toFixed(4)}
                      </span>
                      <span>(Dibulatkan: {selectedCandidate.displayScore})</span>
                    </span>
                  </div>

                  <div className="saw-scorebar-wrap">
                    <div
                      className="saw-scorebar-track"
                      aria-label={`Proporsi kontribusi skor ${selectedCandidate.title}`}
                    >
                      {criteria.map((c, idx) => {
                        const contrib = selectedCandidate.weightedContributions[c.id] ?? 0;
                        const widthPct = Math.max(0, Math.min(100, contrib * 100));
                        return (
                          <div
                            key={c.id}
                            className={`saw-scorebar-seg pattern-${idx % 5}`}
                            style={{ width: `${widthPct}%` }}
                            title={`${c.id} (${c.name}): ${contrib.toFixed(4)}`}
                          >
                            {widthPct >= 10 ? c.id : ''}
                          </div>
                        );
                      })}
                    </div>

                    <div className="saw-scorebar-legend">
                      {criteria.map((c, idx) => {
                        const contrib = selectedCandidate.weightedContributions[c.id] ?? 0;
                        return (
                          <span key={c.id} className="saw-legend-item">
                            <span
                              className={`saw-legend-swatch saw-scorebar-seg pattern-${idx % 5}`}
                              aria-hidden="true"
                            />
                            <span>
                              {c.id}: {contrib.toFixed(4)}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
