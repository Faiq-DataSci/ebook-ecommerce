export type CriterionType = 'BENEFIT' | 'COST';

export type SawCriterionField =
  | 'price'
  | 'ratingAvg'
  | 'salesCount'
  | 'pageCount'
  | 'publishedYear';

export interface SawCriterionFieldOption {
  value: SawCriterionField;
  label: string;
  defaultType: CriterionType;
  defaultDescription: string;
}

export const SAW_CRITERION_FIELD_OPTIONS: SawCriterionFieldOption[] = [
  {
    value: 'price',
    label: 'Harga E-Book',
    defaultType: 'COST',
    defaultDescription: 'Semakin terjangkau harga buku, semakin tinggi nilainya bagi pembeli.',
  },
  {
    value: 'ratingAvg',
    label: 'Rating Pembaca',
    defaultType: 'BENEFIT',
    defaultDescription: 'Nilai ulasan dari pembeli sebelumnya. Semakin tinggi rating, semakin baik.',
  },
  {
    value: 'salesCount',
    label: 'Jumlah Terjual',
    defaultType: 'BENEFIT',
    defaultDescription: 'Seberapa laris buku dibeli pelanggan. Semakin banyak terjual, semakin baik.',
  },
  {
    value: 'pageCount',
    label: 'Jumlah Halaman',
    defaultType: 'BENEFIT',
    defaultDescription: 'Kelengkapan isi buku berdasarkan jumlah halaman.',
  },
  {
    value: 'publishedYear',
    label: 'Tahun Terbit',
    defaultType: 'BENEFIT',
    defaultDescription: 'Seberapa baru edisi buku yang diterbitkan.',
  },
];

export type SpkTab = 'kriteria' | 'matriks';

export interface SawCriterionAdminRecord {
  id: string;
  name: string;
  field: SawCriterionField;
  type: CriterionType;
  weight: number;
  isActive: boolean;
  description?: string;
}

export interface SawLiveMatrixCandidate {
  id: string;
  title: string;
  author: string;
  priceFormatted: string;
  categoryName: string;
  rawValues: Record<string, number>;
  normalizedValues: Record<string, number>;
  weightedContributions: Record<string, number>;
  finalScore: number;
  displayScore: string;
  rank: number;
  isEligible: boolean;
  ineligibleReason?: string;
}

export type SawMatrixDataSource =
  | 'BACKEND_LIVE'
  | 'BACKEND_EMPTY'
  | 'SIMULATION_FALLBACK';

export interface SawMatrixAuditData {
  criteriaVersion: string;
  calculatedAt: string;
  totalAlternatives: number;
  activeCriteriaCount: number;
  totalWeight: number;
  isWeightValid: boolean;
  isSimulation: boolean;
  dataSource: SawMatrixDataSource;
  sourceMessage?: string;
  criteria: SawCriterionAdminRecord[];
  extremeValues: Record<string, { max: number; min: number; type: CriterionType }>;
  candidates: SawLiveMatrixCandidate[];
}

export interface UpdateWeightsPayload {
  replaceAll?: boolean;
  criteria: Array<{
    id: string;
    name?: string;
    field?: SawCriterionField;
    type?: CriterionType;
    weight: number;
    isActive?: boolean;
    description?: string;
  }>;
}
