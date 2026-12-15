import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../features/authentication/hooks/useAuth'
import { subscribeToRealtimeSalesUpdates } from '../../features/dashboard/services/dashboard.service'
import { subscribeAdminActivity } from '../services/adminActivityBus'
import {
  fetchLiveAdminNotifications,
  type LiveAdminNotificationItem,
} from '../services/adminNotifications.service'

export function useAdminNotifications() {
  const { session, isAuthenticated } = useAuth()
  const accessToken = session?.access_token

  const [items, setItems] = useState<LiveAdminNotificationItem[]>([])
  const [attentionCount, setAttentionCount] = useState<number>(0)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return
    setIsLoading(true)
    try {
      const result = await fetchLiveAdminNotifications(accessToken)
      setItems(result.items)
      setAttentionCount(result.attentionCount)
      setErrorMessage(result.errorMessage)
      setLastUpdated(result.fetchedAt)
    } catch {
      setErrorMessage('Gagal memuat notifikasi terbaru dari server.')
    } finally {
      setIsLoading(false)
    }
  }, [accessToken, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true

    fetchLiveAdminNotifications(accessToken)
      .then((result) => {
        if (!active) return
        setItems(result.items)
        setAttentionCount(result.attentionCount)
        setErrorMessage(result.errorMessage)
        setLastUpdated(result.fetchedAt)
      })
      .catch(() => {
        if (!active) return
        setErrorMessage('Gagal memuat notifikasi terbaru dari server.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    const unsubActivity = subscribeAdminActivity(() => {
      void fetchLiveAdminNotifications(accessToken)
        .then((result) => {
          if (!active) return
          setItems(result.items)
          setAttentionCount(result.attentionCount)
          setErrorMessage(result.errorMessage)
          setLastUpdated(result.fetchedAt)
        })
        .catch(() => {})
    })

    const unsubRealtime = subscribeToRealtimeSalesUpdates(() => {
      void fetchLiveAdminNotifications(accessToken)
        .then((result) => {
          if (!active) return
          setItems(result.items)
          setAttentionCount(result.attentionCount)
          setErrorMessage(result.errorMessage)
          setLastUpdated(result.fetchedAt)
        })
        .catch(() => {})
    })

    return () => {
      active = false
      unsubActivity()
      unsubRealtime()
    }
  }, [accessToken, isAuthenticated])

  return {
    items,
    attentionCount,
    isLoading,
    errorMessage,
    lastUpdated,
    refresh,
  }
}
