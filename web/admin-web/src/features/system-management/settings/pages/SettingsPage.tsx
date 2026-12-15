import { Toast } from '../../../../shared/components/ui'
import { AdminAccountSection } from '../components/AdminAccountSection'
import { GeneralSettingsSection } from '../components/GeneralSettingsSection'
import { SecuritySettingsSection } from '../components/SecuritySettingsSection'
import { SystemConfigSection } from '../components/SystemConfigSection'
import { useSettings } from '../hooks/useSettings'
import type { SettingsTabId } from '../types/settings.types'

interface SettingsPageProps {
  onNavigate?: (path: string) => void
}

export function SettingsPage({ onNavigate }: SettingsPageProps) {
  const {
    activeTab,
    setActiveTab,
    user,
    session,
    logout,
    profile,
    profileWarning,
    isLoadingProfile,
    isSavingProfile,
    isSavingPassword,
    health,
    isCheckingHealth,
    toasts,
    loadProfile,
    refreshSystemHealth,
    saveProfile,
    changePassword,
    dismissToast,
  } = useSettings()

  const tabs: Array<{
    id: SettingsTabId
    label: string
  }> = [
    { id: 'general', label: 'Umum' },
    { id: 'account', label: 'Akun Admin' },
    { id: 'system', label: 'Sistem' },
    { id: 'security', label: 'Keamanan' },
  ]

  return (
    <div className="tf-page-container">
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Page Header */}
      <div className="tf-page-header">
        <div className="tf-title-group">
          <h1 className="tf-page-title">Pengaturan</h1>
          <p className="tf-page-subtitle">
            Kelola profil akun admin, pantau status layanan, dan atur keamanan akses.
          </p>
        </div>
      </div>

      {/* Sub-Navigation Tabs Strip */}
      <div
        className="tf-nav-tabs"
        role="tablist"
        aria-label="Navigasi Submenu Pengaturan"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`settings-panel-${tab.id}`}
              className={`tf-tab-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Panel Konten Tab */}
      <div
        id={`settings-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`settings-tab-${activeTab}`}
      >
        {activeTab === 'general' && <GeneralSettingsSection />}

        {activeTab === 'account' && (
          <AdminAccountSection
            profile={profile}
            profileWarning={profileWarning}
            isLoadingProfile={isLoadingProfile}
            isSavingProfile={isSavingProfile}
            isSavingPassword={isSavingPassword}
            hasLiveSupabaseSession={Boolean(session)}
            onRefreshProfile={() => void loadProfile()}
            onSaveProfile={saveProfile}
            onChangePassword={changePassword}
          />
        )}

        {activeTab === 'system' && (
          <SystemConfigSection
            health={health}
            isCheckingHealth={isCheckingHealth}
            onRefreshHealth={() => void refreshSystemHealth()}
            onNavigate={onNavigate}
          />
        )}

        {activeTab === 'security' && (
          <SecuritySettingsSection
            user={user}
            session={session}
            onLogout={logout}
            onNavigate={onNavigate}
          />
        )}
      </div>
    </div>
  )
}
