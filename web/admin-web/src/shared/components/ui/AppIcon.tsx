import {
  Bell,
  BookOpen,
  Calendar,
  ChartColumn,
  ChartLine,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  Circle,
  Download,
  Eye,
  EyeOff,
  Landmark,
  LayoutGrid,
  LogOut,
  Menu,
  ReceiptText,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'

const ICON_REGISTRY: Record<string, LucideIcon> = {
  grid_view: LayoutGrid,
  menu_book: BookOpen,
  receipt_long: ReceiptText,
  payments: Wallet,
  analytics: ChartLine,
  stars: Sparkles,
  tune: SlidersHorizontal,
  bar_chart: ChartColumn,
  account_balance: Landmark,
  download: Download,
  refresh: RefreshCw,
  menu: Menu,
  search: Search,
  close: X,
  keyboard_double_arrow_right: ChevronsRight,
  keyboard_double_arrow_left: ChevronsLeft,
  expand_more: ChevronDown,
  expand_less: ChevronUp,
  logout: LogOut,
  visibility: Eye,
  visibility_off: EyeOff,
  show_chart: TrendingUp,
  calendar_month: Calendar,
  notifications: Bell,
}

export interface AppIconProps {
  name: string
  size?: number
  strokeWidth?: number
  className?: string
  id?: string
  'aria-hidden'?: boolean
}

export function AppIcon({
  name,
  size = 18,
  strokeWidth = 2.2,
  className,
  id,
  'aria-hidden': ariaHidden = true,
}: AppIconProps) {
  const Icon = ICON_REGISTRY[name] ?? Circle
  const classes = className ? `nb-app-icon ${className}` : 'nb-app-icon'

  return (
    <Icon
      id={id}
      size={size}
      strokeWidth={strokeWidth}
      className={classes}
      aria-hidden={ariaHidden}
    />
  )
}
