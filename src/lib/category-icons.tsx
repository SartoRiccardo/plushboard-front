import {
  Banknote,
  Boxes,
  Building2,
  CreditCard,
  Landmark,
  PiggyBank,
  Receipt,
  Scale,
  Store,
  TrendingUp,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react"

// Curated icon palette for account categories; the DB stores the name.
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Landmark,
  Wallet,
  CreditCard,
  PiggyBank,
  Banknote,
  Building2,
  Store,
  Boxes,
  Package: Boxes,
  Receipt,
  Scale,
  TrendingUp,
  Truck,
}

export const ICON_NAMES = Object.keys(CATEGORY_ICONS)

export function CategoryIcon({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  const Icon = CATEGORY_ICONS[name] ?? Landmark
  return <Icon className={className} />
}
