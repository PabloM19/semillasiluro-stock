export type NotificationLevel = 'critical' | 'warning' | 'info'

export type AppNotification = {
  id: string
  level: NotificationLevel
  title: string
  detail: string
  time: string
  section: string
  unread: boolean
}

export const DEMO_NOTIFICATIONS: AppNotification[] = [
  { id: 'n-il-1', level: 'warning', title: 'Revisa las referencias agotadas',
    detail: 'Consulta las existencias y filtra por estado.', time: 'Demostración',
    section: 'Existencias', unread: true },
  { id: 'n-il-2', level: 'info', title: 'Recepción de mercancía',
    detail: 'Puedes ensayar la entrada con el albarán ficticio de Iluro.', time: 'Demostración',
    section: 'Recepción', unread: true },
]

export const LEVEL_META: Record<
  NotificationLevel,
  { label: string; iconBg: string; iconText: string; bar: string; chip: string }
> = {
  critical: {
    label: 'Urgente',
    iconBg: 'bg-[#fde3e0]',
    iconText: 'text-[#c55f58]',
    bar: 'bg-[#c55f58]',
    chip: 'bg-[#fde3e0] text-[#c55f58]',
  },
  warning: {
    label: 'Atención',
    iconBg: 'bg-[#fef3c7]',
    iconText: 'text-[#b45309]',
    bar: 'bg-[#d59036]',
    chip: 'bg-[#fef3c7] text-[#8a5a12]',
  },
  info: {
    label: 'Info',
    iconBg: 'bg-[#e0edf8]',
    iconText: 'text-[#2b6cb0]',
    bar: 'bg-[#3b82c4]',
    chip: 'bg-[#e0edf8] text-[#2b6cb0]',
  },
}
