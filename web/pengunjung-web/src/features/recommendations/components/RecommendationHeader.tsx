import { Award, CheckCircle2, Star, Tag } from 'lucide-react';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';

interface RecommendationHeaderProps {
  isSimulation: boolean;
  calculatedAt: string;
  totalAlternatives: number;
}

export function RecommendationHeader({
  isSimulation,
  totalAlternatives,
}: RecommendationHeaderProps) {
  return (
    <header className="nb-rec-hero">
      <div className="nb-rec-hero-stripe" aria-hidden="true" />

      <div className="nb-stack-3">
        <div className="nb-cluster" style={{ gap: '8px' }}>
          <span className="nb-rec-hero-kicker">
            <Award size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>Pilihan Terbaik BUKU KITA</span>
          </span>
          <Badge tone="yellow">Diperbarui Otomatis</Badge>
          {isSimulation && <SimulationBadge />}
        </div>

        <h1 className="nb-h1" style={{ margin: 0 }}>
          Rekomendasi E-Book Pilihan
        </h1>

        <p
          className="nb-body"
          style={{
            color: 'var(--nb-text-muted)',
            maxWidth: '64ch',
            margin: 0,
          }}
        >
          Temukan bacaan terbaik tanpa bingung memilih. Daftar ini disusun
          otomatis berdasarkan penilaian pembaca, popularitas, dan harga paling
          sepadan di koleksi BUKU KITA.
        </p>

        <div className="nb-rec-hero-highlights">
          <span className="nb-rec-highlight-chip">
            <CheckCircle2 size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>{totalAlternatives} Judul Dibandingkan</span>
          </span>
          <span className="nb-rec-highlight-chip">
            <Star size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>Rating &amp; Minat Pembaca</span>
          </span>
          <span className="nb-rec-highlight-chip">
            <Tag size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>Harga Terbaik</span>
          </span>
        </div>
      </div>
    </header>
  );
}
