import type {
  CriterionType,
  SawCriterionAdminRecord,
  SawLiveMatrixCandidate,
} from '../../types/spk.types';
import { formatRawCriterionValue } from '../../utils/sawMatrixFormatters';

interface SawDecisionAndNormTablesProps {
  criteria: SawCriterionAdminRecord[];
  candidates: SawLiveMatrixCandidate[];
  extremeValues: Record<string, { max: number; min: number; type: CriterionType }>;
  candidateCodeMap: Map<string, string>;
}

export function SawDecisionAndNormTables({
  criteria,
  candidates,
  extremeValues,
  candidateCodeMap,
}: SawDecisionAndNormTablesProps) {
  return (
    <>
      <section className="tf-table-card" aria-label="Data Asli E-Book">
        <div className="saw-stage-head is-yellow">
          <div>
            <span className="saw-stage-kicker">TAHAP 1 · DATA ASLI BUKU</span>
            <h3 className="saw-stage-title">Data Setiap E-Book per Kriteria</h3>
          </div>
          <span className="saw-stage-note">Angka Asli dari Katalog</span>
        </div>

        <div className="tf-table-responsive">
          <table className="tf-table" style={{ minWidth: '820px' }}>
            <thead>
              <tr>
                <th style={{ width: '68px', textAlign: 'center' }}>Kode</th>
                <th>Judul E-Book</th>
                <th>Kategori</th>
                {criteria.map((c) => (
                  <th key={c.id} style={{ textAlign: 'right' }}>
                    {c.id} · {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {candidates.map((cand) => (
                <tr key={cand.id}>
                  <td style={{ textAlign: 'center' }}>
                    <span className="saw-alt-code">{candidateCodeMap.get(cand.id)}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{cand.title}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--nb-text-muted)' }}>
                      {cand.author}
                    </div>
                  </td>
                  <td>
                    <span className="saw-badge">{cand.categoryName}</span>
                  </td>
                  {criteria.map((c) => {
                    const raw = cand.rawValues[c.id] ?? 0;
                    return (
                      <td key={c.id} className="tf-money">
                        <span>{formatRawCriterionValue(c, raw)}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ backgroundColor: 'var(--nb-paper)', fontWeight: 800 }}>
                <td
                  colSpan={3}
                  style={{ textAlign: 'right', padding: '10px 14px', textTransform: 'uppercase' }}
                >
                  Nilai Acuan Terbaik (Tertinggi / Terendah)
                </td>
                {criteria.map((c) => {
                  const ext = extremeValues[c.id];
                  const val = c.type === 'COST' ? ext?.min ?? 0 : ext?.max ?? 0;
                  const prefix = c.type === 'COST' ? 'Terendah' : 'Tertinggi';
                  return (
                    <td key={c.id} className="tf-money" style={{ padding: '10px 14px' }}>
                      <span>
                        {prefix}: {formatRawCriterionValue(c, val)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="tf-table-card" aria-label="Perbandingan Skala Nilai">
        <div className="saw-stage-head is-paper">
          <div>
            <span className="saw-stage-kicker">TAHAP 2 · PERBANDINGAN SKALA (0 SAMPAI 1)</span>
            <h3 className="saw-stage-title">Nilai Perbandingan Setiap Kriteria</h3>
          </div>
          <span className="saw-stage-note">Skala 0,0000 sampai 1,0000</span>
        </div>

        <div className="tf-table-responsive">
          <table className="tf-table" style={{ minWidth: '780px' }}>
            <thead>
              <tr>
                <th style={{ width: '68px', textAlign: 'center' }}>Kode</th>
                <th>Judul E-Book</th>
                {criteria.map((c) => (
                  <th key={c.id} style={{ textAlign: 'right' }}>
                    Nilai {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {candidates.map((cand) => (
                <tr key={cand.id}>
                  <td style={{ textAlign: 'center' }}>
                    <span className="saw-alt-code">{candidateCodeMap.get(cand.id)}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{cand.title}</div>
                  </td>
                  {criteria.map((c) => {
                    const norm = cand.normalizedValues[c.id] ?? 0;
                    const isOptimal = Math.abs(norm - 1) < 1e-9;
                    return (
                      <td key={c.id} className="tf-money">
                        <span className={isOptimal ? 'saw-optimal-val' : undefined}>
                          {norm.toFixed(4)}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
