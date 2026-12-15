import { useEffect, useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { Command } from 'cmdk'
import { AppIcon } from '../../../shared/components/ui'
import { adminQueryKeys } from '../../query/queryClient'
import {
  getQuickSearchMenus,
  searchAdminGlobally,
  searchMenusOnly,
  type GlobalSearchGroup,
  type GlobalSearchResultItem,
} from '../../services/adminGlobalSearch.service'

interface AdminCommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectResult: (result: GlobalSearchResultItem) => void
}

const GROUP_ORDER: readonly GlobalSearchGroup[] = [
  'menu',
  'ebook',
  'pesanan',
  'kategori',
  'penulis',
  'pelanggan',
]

const GROUP_HEADINGS: Record<GlobalSearchGroup, string> = {
  menu: 'Menu & Aksi Cepat',
  ebook: 'E-Book Katalog',
  pesanan: 'Pesanan',
  kategori: 'Kategori',
  penulis: 'Penulis',
  pelanggan: 'Pelanggan',
}

export function AdminCommandPalette({
  open,
  onOpenChange,
  onSelectResult,
}: AdminCommandPaletteProps) {
  const [inputValue, setInputValue] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => {
    if (!open) return
    const trimmed = inputValue.trim()
    if (trimmed.length < 2) {
      const timer = window.setTimeout(() => setDebouncedQuery(''), 0)
      return () => window.clearTimeout(timer)
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [inputValue, open])

  const trimmedInput = inputValue.trim()
  const instantMenuResults = useMemo(
    () => (trimmedInput ? searchMenusOnly(trimmedInput) : getQuickSearchMenus()),
    [trimmedInput],
  )

  const remoteSearchQuery = useQuery({
    queryKey: adminQueryKeys.globalSearch.query(debouncedQuery),
    enabled: open && debouncedQuery.length >= 2,
    staleTime: 30_000,
    queryFn: () => searchAdminGlobally(debouncedQuery),
  })

  const isWaitingDebounce =
    trimmedInput.length >= 2 && trimmedInput !== debouncedQuery
  const isSearchingRemote =
    trimmedInput.length >= 2 &&
    (isWaitingDebounce || remoteSearchQuery.isFetching)

  const activeResults: GlobalSearchResultItem[] = useMemo(() => {
    if (trimmedInput.length < 2) return instantMenuResults
    if (debouncedQuery === trimmedInput && remoteSearchQuery.data) {
      return remoteSearchQuery.data.results
    }
    return instantMenuResults
  }, [trimmedInput, debouncedQuery, instantMenuResults, remoteSearchQuery.data])

  const backendOffline =
    trimmedInput.length >= 2 &&
    debouncedQuery === trimmedInput &&
    Boolean(
      remoteSearchQuery.isError || remoteSearchQuery.data?.backendUnavailable,
    )

  const groupedResults = useMemo(() => {
    const map = new Map<GlobalSearchGroup, GlobalSearchResultItem[]>()
    for (const item of activeResults) {
      const bucket = map.get(item.group) ?? []
      bucket.push(item)
      map.set(item.group, bucket)
    }
    return GROUP_ORDER.filter((group) => (map.get(group)?.length ?? 0) > 0).map(
      (group) => ({
        group,
        heading: GROUP_HEADINGS[group],
        items: map.get(group) ?? [],
      }),
    )
  }, [activeResults])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setInputValue('')
      setDebouncedQuery('')
    }
    onOpenChange(nextOpen)
  }

  const handleSelectItem = (item: GlobalSearchResultItem) => {
    setInputValue('')
    setDebouncedQuery('')
    onOpenChange(false)
    onSelectResult(item)
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="nb-cmdk-overlay" />
        <Dialog.Content className="nb-cmdk-content">
          <Dialog.Title className="visually-hidden">
            Pencarian Cepat dan Navigasi Admin
          </Dialog.Title>
          <Dialog.Description className="visually-hidden">
            Cari menu, e-book, pesanan, kategori, penulis, atau pelanggan lalu
            tekan Enter untuk membuka.
          </Dialog.Description>

          <Command
            className="nb-cmdk-root"
            label="Pencarian cepat admin"
            shouldFilter={false}
            loop
          >
            <div className="nb-cmdk-input-bar">
              <AppIcon name="search" size={18} className="nb-cmdk-input-icon" />
              <Command.Input
                value={inputValue}
                onValueChange={setInputValue}
                placeholder="Cari menu, judul e-book, kode pesanan, penulis, atau pelanggan..."
                className="nb-cmdk-input"
                aria-label="Kata kunci pencarian admin"
              />
              {inputValue && (
                <button
                  type="button"
                  className="nb-cmdk-clear-btn"
                  onClick={() => {
                    setInputValue('')
                    setDebouncedQuery('')
                  }}
                >
                  Hapus
                </button>
              )}
              <button
                type="button"
                className="nb-cmdk-close-btn"
                onClick={() => handleOpenChange(false)}
                aria-label="Tutup pencarian cepat"
              >
                Esc
              </button>
            </div>

            {backendOffline && (
              <div className="nb-cmdk-notice" role="status">
                Pencarian data server sedang tidak tersedia. Navigasi menu cepat
                tetap dapat digunakan.
              </div>
            )}

            <Command.List className="nb-cmdk-list">
              {isSearchingRemote && activeResults.length === 0 && (
                <div className="nb-cmdk-loading" role="status">
                  Sedang mencari &quot;{trimmedInput}&quot; di katalog, pesanan,
                  dan pelanggan...
                </div>
              )}

              {!isSearchingRemote && groupedResults.length === 0 && (
                <Command.Empty className="nb-cmdk-empty">
                  Tidak ditemukan hasil untuk &quot;{trimmedInput}&quot;. Coba
                  kata kunci lain.
                </Command.Empty>
              )}

              {groupedResults.map((section) => (
                <Command.Group
                  key={section.group}
                  heading={section.heading}
                  className="nb-cmdk-group"
                >
                  {section.items.map((item) => (
                    <Command.Item
                      key={item.id}
                      value={`${item.group}-${item.id}-${item.title}`}
                      onSelect={() => handleSelectItem(item)}
                      className="nb-cmdk-item"
                    >
                      <div className="nb-cmdk-item-top">
                        <span className="nb-cmdk-item-title">{item.title}</span>
                        {item.badge && (
                          <span className="nb-cmdk-item-badge">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <span className="nb-cmdk-item-sub">{item.subtitle}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>

            <div className="nb-cmdk-footer">
              <span>
                {isSearchingRemote
                  ? 'Memuat data server...'
                  : trimmedInput.length >= 2
                    ? `${activeResults.length} hasil ditemukan`
                    : 'Ketik minimal 2 huruf untuk cari e-book, pesanan & pelanggan'}
              </span>
              <div className="nb-cmdk-footer-keys">
                <span>
                  <kbd>↑</kbd> <kbd>↓</kbd> Pilih
                </span>
                <span>
                  <kbd>Enter</kbd> Buka
                </span>
                <span>
                  <kbd>Esc</kbd> Tutup
                </span>
              </div>
            </div>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
