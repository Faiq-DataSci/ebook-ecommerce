import { useCallback, useEffect, useState } from 'react';
import { recordAdminActivity } from '../../../app/services/adminActivityBus';
import {
  ConfirmDialog,
  EmptyState,
  PageContentSkeleton,
  Toast,
  type ToastMessage,
} from '../../../shared/components/ui';
import { useAuth } from '../../authentication/hooks/useAuth';
import { SawCriteriaTablePanel } from '../components/SawCriteriaTablePanel';
import { SawLiveMatrixAuditor } from '../components/SawLiveMatrixAuditor';
import { SawWeightEditModal } from '../components/SawWeightEditModal';
import { spkAdminService } from '../services/spkAdmin.service';
import type {
  SawCriterionAdminRecord,
  SawMatrixAuditData,
  SpkTab,
} from '../types/spk.types';

interface SpkRecommendationPageProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export function SpkRecommendationPage({
  currentPath = '/admin/spk/kriteria',
  onNavigate,
}: SpkRecommendationPageProps) {
  const activeTab: SpkTab = currentPath.includes('/matriks') ? 'matriks' : 'kriteria';

  const handleTabChange = (tab: SpkTab) => {
    if (onNavigate) {
      if (tab === 'kriteria') onNavigate('/admin/spk/kriteria');
      else if (tab === 'matriks') onNavigate('/admin/spk/matriks');
    }
  };

  // State Criteria & Bobot
  const [criteria, setCriteria] = useState<SawCriterionAdminRecord[]>([]);
  const [isLoadingCriteria, setIsLoadingCriteria] = useState(true);
  const [criteriaError, setCriteriaError] = useState<string | null>(null);
  const [selectedCriterionForEdit, setSelectedCriterionForEdit] = useState<SawCriterionAdminRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // State Audit Matriks
  const [auditData, setAuditData] = useState<SawMatrixAuditData | null>(null);
  const [isLoadingMatrix, setIsLoadingMatrix] = useState(false);
  const [matrixError, setMatrixError] = useState<string | null>(null);

  // Feedback Toasts & Dialogs
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const showToast = (type: ToastMessage['type'], text: string) => {
    setToasts((prev) => [
      ...prev,
      { id: 'toast-' + Date.now() + Math.random(), type, text },
    ]);
  };
  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  const { session } = useAuth();
  const accessToken = session?.access_token;

  // Load Criteria & Weights from Backend
  const loadCriteria = useCallback(async () => {
    setIsLoadingCriteria(true);
    setCriteriaError(null);
    try {
      const res = await spkAdminService.getActiveSawWeights(accessToken);
      setCriteria(res.criteria);
    } catch (err: unknown) {
      setCriteria([]);
      setAuditData(null);
      setCriteriaError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat kriteria penilaian dari server.',
      );
    } finally {
      setIsLoadingCriteria(false);
    }
  }, [accessToken]);

  useEffect(() => {
    let isCancelled = false;
    spkAdminService
      .getActiveSawWeights(accessToken)
      .then((res) => {
        if (!isCancelled) {
          setCriteria(res.criteria);
          setCriteriaError(null);
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          setCriteria([]);
          setAuditData(null);
          setCriteriaError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat kriteria penilaian dari server.',
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingCriteria(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [accessToken]);

  // Load Matrix Audit Data when criteria change
  const refreshMatrix = async (targetCriteria: SawCriterionAdminRecord[] = criteria) => {
    setIsLoadingMatrix(true);
    setMatrixError(null);
    try {
      const data = await spkAdminService.getLiveMatrixAuditData(targetCriteria, accessToken);
      setAuditData(data);
    } catch (err: unknown) {
      setAuditData(null);
      setMatrixError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat hasil perhitungan rekomendasi dari server.',
      );
    } finally {
      setIsLoadingMatrix(false);
    }
  };

  useEffect(() => {
    if (isLoadingCriteria || criteriaError) return;

    let isCancelled = false;
    spkAdminService
      .getLiveMatrixAuditData(criteria, accessToken)
      .then((data) => {
        if (!isCancelled) {
          setAuditData(data);
          setMatrixError(null);
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          setAuditData(null);
          setMatrixError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat hasil perhitungan rekomendasi dari server.',
          );
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingMatrix(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [criteria, criteriaError, isLoadingCriteria, accessToken]);

  // Handler: Update Bobot Kriteria Lokal dari Modal
  const handleUpdateCriterionWeight = (id: string, newWeight: number) => {
    setCriteria((prev) =>
      prev.map((c) => (c.id === id ? { ...c, weight: newWeight } : c)),
    );
    showToast(
      'info',
      `Bobot ${id} diubah sementara menjadi ${Math.round(newWeight * 100)}% (${newWeight.toFixed(2)}). Pastikan total 100% sebelum disimpan.`,
    );
  };

  // Handler: Simpan Konfigurasi Kriteria & Bobot ke Server (dengan Dialog Konfirmasi)
  const handleRequestSaveWeights = (weightsToSave: SawCriterionAdminRecord[]) => {
    const activeItems = weightsToSave.filter((c) => c.isActive);
    const total = activeItems.reduce((sum, c) => sum + c.weight, 0);
    if (activeItems.length === 0) {
      showToast('error', 'Gagal menyimpan: minimal harus ada 1 kriteria yang aktif.');
      return;
    }
    if (Math.abs(total - 1.0) > 1e-4) {
      showToast(
        'error',
        `Gagal menyimpan: total bobot kriteria aktif harus pas 100% atau 1,00 (saat ini: ${Math.round(total * 100)}%).`,
      );
      return;
    }

    setConfirmDialog({
      open: true,
      title: 'Simpan Pengaturan Penilaian Baru?',
      description: `Anda akan menyimpan ${weightsToSave.length} kriteria (${activeItems.length} aktif, total bobot 100%). Urutan buku rekomendasi di halaman toko akan langsung mengikuti aturan baru ini.`,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, open: false }));
        setIsSaving(true);
        try {
          const res = await spkAdminService.updateSawWeights(
            {
              replaceAll: true,
              criteria: weightsToSave.map((c) => ({
                id: c.id,
                name: c.name,
                field: c.field,
                type: c.type,
                weight: c.isActive ? c.weight : 0,
                isActive: c.isActive,
                description: c.description,
              })),
            },
            accessToken,
          );
          const nextCriteria =
            res.criteria && res.criteria.length > 0 ? res.criteria : weightsToSave;
          setCriteria(nextCriteria);
          showToast('success', res.message);
          recordAdminActivity({
            section: 'rekomendasi',
            moduleLabel: 'Atur Penilaian',
            title: `Memperbarui ${activeItems.length} kriteria penilaian`,
            description: 'Pengaturan bobot rekomendasi e-book telah disimpan.',
            targetPath: '/admin/spk/kriteria',
          });
          await refreshMatrix(nextCriteria);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Gagal menyimpan bobot';
          showToast('error', msg);
        } finally {
          setIsSaving(false);
        }
      },
    });
  };

  // Handler: Muat ulang kriteria & bobot terbaru dari server
  const handleReloadWeights = async () => {
    try {
      const res = await spkAdminService.getActiveSawWeights(accessToken);
      setCriteria(res.criteria);
      setCriteriaError(null);
      showToast('success', 'Kriteria dan bobot terbaru berhasil dimuat dari server.');
      await refreshMatrix(res.criteria);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal memuat ulang kriteria penilaian dari server.';
      showToast('error', msg);
    }
  };

  return (
    <div className="tf-page-container">
      {/* Toast Notification Container */}
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Page Header (Neubrutalism Zona C) */}
      <div className="tf-page-header">
        <div className="tf-title-group">
          <h1 className="tf-page-title">Rekomendasi E-Book</h1>
          <p className="tf-page-subtitle">
            Atur faktor penilaian dan lihat urutan rekomendasi buku terbaik untuk pelanggan (metode SAW).
          </p>
        </div>
      </div>

      {/* Sub-Navigation Tabs Strip */}
      <div className="tf-nav-tabs" role="tablist" aria-label="Navigasi Submenu Rekomendasi">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'kriteria'}
          className={`tf-tab-btn ${activeTab === 'kriteria' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('kriteria')}
        >
          <span>Atur Penilaian</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'matriks'}
          className={`tf-tab-btn ${activeTab === 'matriks' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('matriks')}
        >
          <span>Hasil Peringkat</span>
        </button>
      </div>

      {criteriaError ? (
        <EmptyState
          title="Gagal memuat kriteria penilaian"
          description={criteriaError}
          actionLabel="Coba Lagi"
          onAction={() => void loadCriteria()}
        />
      ) : (
        <>
          {/* TAB 1: KRITERIA & BOBOT PANEL */}
          {activeTab === 'kriteria' &&
            (isLoadingCriteria ? (
              <PageContentSkeleton variant="spk" embedded />
            ) : (
              <SawCriteriaTablePanel
                criteria={criteria}
                onOpenEditModal={(c) => setSelectedCriterionForEdit(c)}
                onSaveAllWeights={handleRequestSaveWeights}
                onReloadWeights={() => void handleReloadWeights()}
                isSaving={isSaving}
              />
            ))}

          {/* TAB 2: AUDIT MATRIKS SAW PANEL */}
          {activeTab === 'matriks' &&
            (matrixError ? (
              <EmptyState
                title="Gagal memuat hasil peringkat"
                description={matrixError}
                actionLabel="Coba Lagi"
                onAction={() => void refreshMatrix()}
              />
            ) : !auditData || isLoadingMatrix ? (
              <PageContentSkeleton variant="spk" embedded />
            ) : (
              <SawLiveMatrixAuditor
                auditData={auditData}
                onRefreshMatrix={() => void refreshMatrix()}
                isLoading={isLoadingMatrix}
              />
            ))}
        </>
      )}

      {/* EDIT WEIGHT MODAL */}
      <SawWeightEditModal
        key={selectedCriterionForEdit?.id ?? 'closed'}
        criterion={selectedCriterionForEdit}
        onClose={() => setSelectedCriterionForEdit(null)}
        onUpdateCriterionWeight={handleUpdateCriterionWeight}
      />

      {/* CONFIRMATION DIALOG */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        confirmLabel="Simpan Pengaturan"
        confirmVariant="primary"
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      >
        <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5 }}>
          {confirmDialog.description}
        </p>
      </ConfirmDialog>
    </div>
  );
}
