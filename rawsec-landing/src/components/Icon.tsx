import {
  ArrowRight, Check, Clock, Eye, FileCheckCorner, Globe, KeyRound, LifeBuoy, Mail,
  MessageCircle, Phone, Scale, ShieldAlert, Workflow, Wrench, X,
} from 'lucide-react'
import type { LucideProps } from 'lucide-react'

const ICONS = {
  alert: ShieldAlert,
  arrow: ArrowRight,
  check: Check,
  clock: Clock,
  eye: Eye,
  file: FileCheckCorner,
  globe: Globe,
  key: KeyRound,
  lifebuoy: LifeBuoy,
  mail: Mail,
  message: MessageCircle,
  phone: Phone,
  scale: Scale,
  workflow: Workflow,
  wrench: Wrench,
  x: X,
} as const

export type IconName = keyof typeof ICONS

export function Icon({ name, size = 20, ...props }: { name: IconName } & LucideProps) {
  const Component = ICONS[name]
  return <Component size={size} strokeWidth={2} aria-hidden="true" {...props} />
}
