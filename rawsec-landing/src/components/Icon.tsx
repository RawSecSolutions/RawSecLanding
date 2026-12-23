import {
  ArrowRight, Check, CirclePlus, Clock, Eye, FileCheckCorner, Globe, KeyRound, LifeBuoy, Mail,
  MessageCircle, Pause, Phone, Play, Scale, ShieldAlert, Workflow, Wrench, X,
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
  pause: Pause,
  phone: Phone,
  play: Play,
  plus: CirclePlus,
  scale: Scale,
  workflow: Workflow,
  wrench: Wrench,
  x: X,
} as const

export type IconName = keyof typeof ICONS

/** `size` va en px de celular; se pasa a rem para que el ícono crezca con la letra en computador. */
export function Icon({ name, size = 20, ...props }: { name: IconName; size?: number } & Omit<LucideProps, 'size'>) {
  const Component = ICONS[name]
  return <Component size={`${size / 16}rem`} strokeWidth={2} aria-hidden="true" {...props} />
}
