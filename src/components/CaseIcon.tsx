import {
  Banknote,
  Briefcase,
  Building2,
  Car,
  Copyright,
  Handshake,
  HardHat,
  Heart,
  HeartPulse,
  Home,
  KeyRound,
  Landmark,
  PieChart,
  Scale,
  Scroll,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  FileText,
  type LucideIcon,
} from 'lucide-react'

/** Keep the icon names in the catalogue without pulling in the entire Lucide namespace. */
const icons: Record<string, LucideIcon> = {
  Banknote,
  Briefcase,
  Building2,
  Car,
  Copyright,
  Handshake,
  HardHat,
  Heart,
  HeartPulse,
  Home,
  KeyRound,
  Landmark,
  PieChart,
  Scale,
  Scroll,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
}
export function CaseIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = icons[name] ?? FileText
  return <Icon size={size} />
}
