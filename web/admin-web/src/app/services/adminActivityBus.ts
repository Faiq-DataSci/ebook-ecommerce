export type AdminNotificationSection =
  | 'pesanan'
  | 'keuangan'
  | 'katalog'
  | 'rekomendasi'
  | 'laporan'
  | 'sistem'

export interface RecordedAdminActivity {
  id: string
  section: AdminNotificationSection
  moduleLabel: string
  title: string
  description: string
  targetPath: string
  createdAt: string
}

const STORAGE_KEY = 'admin_web_recent_activities_v1'
const ACTIVITY_EVENT_NAME = 'admin:activity-changed'
const MAX_STORED_ACTIVITIES = 15

function readStoredActivities(): RecordedAdminActivity[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as RecordedAdminActivity[]) : []
  } catch {
    return []
  }
}

function writeStoredActivities(items: RecordedAdminActivity[]): void {
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_STORED_ACTIVITIES)),
    )
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
}

export function getRecordedAdminActivities(): RecordedAdminActivity[] {
  return readStoredActivities()
}

export function recordAdminActivity(input: {
  section: AdminNotificationSection
  moduleLabel: string
  title: string
  description: string
  targetPath: string
}): void {
  const entry: RecordedAdminActivity = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    section: input.section,
    moduleLabel: input.moduleLabel,
    title: input.title,
    description: input.description,
    targetPath: input.targetPath,
    createdAt: new Date().toISOString(),
  }

  const next = [entry, ...readStoredActivities()].slice(0, MAX_STORED_ACTIVITIES)
  writeStoredActivities(next)
  window.dispatchEvent(new CustomEvent(ACTIVITY_EVENT_NAME, { detail: entry }))
}

export function subscribeAdminActivity(listener: () => void): () => void {
  const handler = () => listener()
  window.addEventListener(ACTIVITY_EVENT_NAME, handler)
  return () => {
    window.removeEventListener(ACTIVITY_EVENT_NAME, handler)
  }
}
