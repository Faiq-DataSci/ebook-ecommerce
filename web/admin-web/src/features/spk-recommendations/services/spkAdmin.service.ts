import { apiClient, ApiError } from '../../../services/api/apiClient';
import type {
  SawCriterionAdminRecord,
  SawCriterionField,
  SawLiveMatrixCandidate,
  SawMatrixAuditData,
  UpdateWeightsPayload,
} from '../types/spk.types';

const VALID_FIELDS = new Set<SawCriterionField>([
  'price',
  'ratingAvg',
  'salesCount',
  'pageCount',
  'publishedYear',
]);

function normalizeField(field: string): SawCriterionField {
  return VALID_FIELDS.has(field as SawCriterionField)
    ? (field as SawCriterionField)
    : 'price';
}

interface BackendCriterion {
  id: string;
  name: string;
  field: string;
  type: 'BENEFIT' | 'COST';
  weight: number;
  isActive?: boolean;
  description?: string;
}

function mapBackendCriteria(items: BackendCriterion[]): SawCriterionAdminRecord[] {
  return items.map((c) => ({
    id: c.id,
    name: c.name,
    field: normalizeField(c.field),
    type: c.type,
    weight: c.weight,
    isActive: c.isActive !== false,
    description:
      c.description ||
      (c.type === 'COST'
        ? 'Semakin rendah nilainya, semakin menguntungkan pembeli.'
        : 'Semakin tinggi nilainya, semakin menguntungkan pembeli.'),
  }));
}

function toFriendlyApiError(err: unknown, fallbackMessage: string): Error {
  if (err instanceof ApiError) {
    if (err.statusCode === 0) {
      return new Error(
        `${fallbackMessage}: server tidak dapat dihubungi. Coba lagi beberapa saat.`,
        { cause: err },
      );
    }
    if (err.statusCode === 401 || err.statusCode === 403) {
      return new Error(
        `${fallbackMessage}: sesi masuk sudah berakhir atau akun tidak memiliki akses admin.`,
        { cause: err },
      );
    }
    return new Error(err.message || fallbackMessage, { cause: err });
  }
  return err instanceof Error
    ? err
    : new Error(fallbackMessage, { cause: err });
}

export const spkAdminService = {
  // Ambil daftar kriteria dan bobot aktif langsung dari backend
  async getActiveSawWeights(token?: string): Promise<{
    criteria: SawCriterionAdminRecord[];
    updatedAt: string;
  }> {
    try {
      const json = await apiClient.get<{
        criteria?: BackendCriterion[];
        updatedAt?: string;
      }>('/admin/saw/weights', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      const mapped = mapBackendCriteria(json.data?.criteria || []);
      if (mapped.length === 0) {
        throw new Error(
          'Kriteria penilaian belum tersedia di server. Simpan konfigurasi kriteria terlebih dahulu.',
        );
      }

      return {
        criteria: mapped,
        updatedAt: json.data?.updatedAt || new Date().toISOString(),
      };
    } catch (err) {
      throw toFriendlyApiError(err, 'Gagal memuat kriteria penilaian');
    }
  },

  // Simpan pembaharuan kriteria & bobot ke backend (tanpa false-success)
  async updateSawWeights(
    payload: UpdateWeightsPayload,
    token?: string,
  ): Promise<{
    success: boolean;
    message: string;
    criteria?: SawCriterionAdminRecord[];
    updatedAt?: string;
  }> {
    const activeItems = payload.criteria.filter((c) => c.isActive !== false);
    const totalWeight = activeItems.reduce((acc, c) => acc + c.weight, 0);
    if (activeItems.length === 0) {
      throw new Error('Minimal harus ada 1 kriteria yang berstatus AKTIF.');
    }
    if (Math.abs(totalWeight - 1.0) > 1e-4) {
      throw new Error(
        `Total bobot kriteria aktif harus berjumlah 1,00 (aktual: ${totalWeight.toFixed(2)})`,
      );
    }

    try {
      const json = await apiClient.put<{
        criteria?: BackendCriterion[];
        updatedAt?: string;
      }>('/admin/saw/weights', payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      return {
        success: true,
        message:
          json.message ||
          'Pengaturan kriteria dan bobot rekomendasi berhasil disimpan.',
        criteria: json.data?.criteria
          ? mapBackendCriteria(json.data.criteria)
          : undefined,
        updatedAt: json.data?.updatedAt,
      };
    } catch (err) {
      throw toFriendlyApiError(err, 'Gagal menyimpan pengaturan');
    }
  },

  // Dapatkan dataset audit matriks SAW otomatis dari backend (/recommendations/saw)
  async getLiveMatrixAuditData(
    allCriteria: SawCriterionAdminRecord[],
    token?: string,
  ): Promise<SawMatrixAuditData> {
    const calculatedAt = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    try {
      const json = (await apiClient.get<
        Array<{
          rank: number;
          ebookId: string;
          title: string;
          sawScore: number;
          displayScore: string;
          author?: string;
          price?: string | number;
          category?: { id: string; name: string; slug: string };
          rawValues?: Record<string, number>;
          normalizedValues?: Record<string, number>;
        }>
      >('/recommendations/saw?limit=20', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })) as {
        success?: boolean;
        data?: Array<{
          rank: number;
          ebookId: string;
          title: string;
          sawScore: number;
          displayScore: string;
          author?: string;
          price?: string | number;
          category?: { id: string; name: string; slug: string };
          rawValues?: Record<string, number>;
          normalizedValues?: Record<string, number>;
        }>;
        meta?: {
          activeCriteria?: BackendCriterion[];
        };
      };

      const rawItems = Array.isArray(json.data) ? json.data : [];
      const backendCriteriaRaw = json.meta?.activeCriteria;
      const activeCriteria: SawCriterionAdminRecord[] =
        backendCriteriaRaw && backendCriteriaRaw.length > 0
          ? mapBackendCriteria(backendCriteriaRaw).filter((c) => c.isActive)
          : allCriteria.filter((c) => c.isActive);

      const totalWeight = activeCriteria.reduce((acc, c) => acc + c.weight, 0);
      const isWeightValid =
        activeCriteria.length > 0 && Math.abs(totalWeight - 1.0) <= 1e-4;

      // Backend aktif, namun belum ada e-book aktif di database
      if (rawItems.length === 0) {
        return {
          criteriaVersion: 'BACKEND_LIVE_SAW',
          calculatedAt,
          totalAlternatives: 0,
          activeCriteriaCount: activeCriteria.length,
          totalWeight,
          isWeightValid,
          dataSource: 'BACKEND_EMPTY',
          sourceMessage:
            'Belum ada e-book aktif yang bisa dihitung. Tambahkan atau aktifkan e-book di menu Katalog terlebih dahulu.',
          criteria: activeCriteria,
          extremeValues: {},
          candidates: [],
        };
      }

      // Hitung nilai ekstremum (Min/Max) langsung dari rawValues hasil backend
      const extremeValues: Record<
        string,
        { max: number; min: number; type: 'BENEFIT' | 'COST' }
      > = {};
      for (const crit of activeCriteria) {
        const vals = rawItems.map(
          (item) => item.rawValues?.[crit.id] ?? item.rawValues?.[crit.field] ?? 0,
        );
        extremeValues[crit.id] = {
          min: vals.length > 0 ? Math.min(...vals) : 0,
          max: vals.length > 0 ? Math.max(...vals) : 0,
          type: crit.type,
        };
      }

      const candidates: SawLiveMatrixCandidate[] = rawItems.map((item) => {
        const rawValues: Record<string, number> = {};
        const normalizedValues: Record<string, number> = {};
        const weightedContributions: Record<string, number> = {};

        for (const crit of activeCriteria) {
          const rawVal =
            item.rawValues?.[crit.id] ?? item.rawValues?.[crit.field] ?? 0;
          const normVal = item.normalizedValues?.[crit.id] ?? 0;
          rawValues[crit.id] = rawVal;
          normalizedValues[crit.id] = normVal;
          weightedContributions[crit.id] = crit.weight * normVal;
        }

        const priceNum =
          typeof item.price === 'number'
            ? item.price
            : parseFloat(String(item.price ?? rawValues.C1 ?? 0)) || 0;

        return {
          id: item.ebookId,
          title: item.title,
          author: item.author || 'Penulis Tidak Tercatat',
          priceFormatted: `Rp ${priceNum.toLocaleString('id-ID')}`,
          categoryName: item.category?.name || 'Umum',
          rawValues,
          normalizedValues,
          weightedContributions,
          finalScore: item.sawScore,
          displayScore: item.displayScore || item.sawScore.toFixed(3),
          rank: item.rank,
          isEligible: true,
        };
      });

      return {
        criteriaVersion: 'BACKEND_LIVE_SAW',
        calculatedAt,
        totalAlternatives: candidates.length,
        activeCriteriaCount: activeCriteria.length,
        totalWeight,
        isWeightValid,
        dataSource: 'BACKEND_LIVE',
        sourceMessage:
          'Dihitung otomatis dari data e-book aktif di toko menggunakan kriteria penilaian saat ini.',
        criteria: activeCriteria,
        extremeValues,
        candidates,
      };
    } catch (err) {
      throw toFriendlyApiError(err, 'Gagal memuat hasil perhitungan rekomendasi');
    }
  },
};
