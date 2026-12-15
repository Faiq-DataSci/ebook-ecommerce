import type { ReactNode } from 'react'

interface AdminPageHeaderProps {
  title: string
  description?: string
  badge?: ReactNode
  meta?: ReactNode
  actions?: ReactNode
}

export function AdminPageHeader({
  title,
  description,
  badge,
  meta,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header className="aw-page-header">
      <div className="aw-page-header-copy">
        {badge && <div className="aw-page-header-badges">{badge}</div>}
        <h1 className="aw-page-title">{title}</h1>
        {description && <p className="aw-page-description">{description}</p>}
        {meta && <div className="aw-page-meta">{meta}</div>}
      </div>
      {actions && <div className="aw-page-actions">{actions}</div>}
    </header>
  )
}
