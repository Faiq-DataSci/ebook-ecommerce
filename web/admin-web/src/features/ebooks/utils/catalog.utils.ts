import { formatRupiah } from '../../../shared/utils/formatters'

export { formatRupiah }

export interface CategoryVisualMeta {
  icon: string
  activeBg: string
  swatchBg: string
}

const FALLBACK_CATEGORY_SWATCHES: Array<{ activeBg: string; swatchBg: string }> = [
  { activeBg: '#E0F2FE', swatchBg: '#74B9FF' },
  { activeBg: '#F3E8FF', swatchBg: '#B8A9FA' },
  { activeBg: '#D1FAE5', swatchBg: '#88D498' },
  { activeBg: '#FEF3C7', swatchBg: '#FFD23F' },
  { activeBg: '#FFEDD5', swatchBg: '#FFA552' },
]

function hashSlugIndex(slug: string): number {
  let hash = 0
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 997
  }
  return hash % FALLBACK_CATEGORY_SWATCHES.length
}

export function cleanCategoryLabel(name: string): string {
  return name.replace(/^DATA SIMULASI\s*[\u2014-]\s*/i, '').trim()
}

export function getCategoryMeta(slug?: string): CategoryVisualMeta {
  switch (slug) {
    case 'rekayasa-perangkat-lunak':
      return { icon: 'code', activeBg: '#E0F2FE', swatchBg: '#74B9FF' }
    case 'sains-data-kecerdasan-buatan':
      return { icon: 'psychology', activeBg: '#F3E8FF', swatchBg: '#B8A9FA' }
    case 'basis-data-cloud':
      return { icon: 'database', activeBg: '#FEF3C7', swatchBg: '#FFD23F' }
    case 'keamanan-siber':
      return { icon: 'security', activeBg: '#FFEDD5', swatchBg: '#FFA552' }
    case 'desain-ui-ux':
      return { icon: 'palette', activeBg: '#D1FAE5', swatchBg: '#88D498' }
    default: {
      if (!slug) {
        return { icon: 'folder', activeBg: '#FEF3C7', swatchBg: '#FFD23F' }
      }
      const pick = FALLBACK_CATEGORY_SWATCHES[hashSlugIndex(slug)]
      return { icon: 'folder', ...pick }
    }
  }
}
