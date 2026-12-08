import { getInitials } from '@/lib/app-preferences'

export type UserRole = 'Administrador' | 'Almacén' | 'Ventas' | 'Preparación' | 'Entradas'
export type UserStatus = 'active' | 'inactive'

export type AppUser = {
  id: string
  displayName: string
  username: string
  email: string
  phone: string
  role: UserRole
  department: string
  status: UserStatus
  permissions: string[]
  notes: string
  lastAccess: string
  createdAt: string
}

const STORAGE_KEY = 'iluro-stock-users-v1'

export const USER_ROLES: UserRole[] = ['Administrador', 'Almacén', 'Ventas', 'Preparación', 'Entradas']

export const PERMISSION_OPTIONS = [
  'Ver márgenes',
  'Gestionar usuarios',
  'Registrar entradas',
  'Registrar salidas',
  'Gestionar pedidos',
  'Confirmar OCR',
  'Exportar datos',
  'Editar procedencias',
] as const

export const DEFAULT_APP_USERS: AppUser[] = [
  {
    id: 'u-admin',
    displayName: 'Usuario Administrador',
    username: 'admin',
    email: 'admin@iluro.example',
    phone: '+34 971 000 001',
    role: 'Administrador',
    department: 'Dirección',
    status: 'active',
    permissions: ['Ver márgenes', 'Gestionar usuarios', 'Confirmar OCR', 'Exportar datos', 'Editar procedencias'],
    notes: 'Acceso completo al panel de stock y configuración.',
    lastAccess: 'Hoy, 10:02',
    createdAt: '2024-01-10',
  },
  {
    id: 'u-almacen',
    displayName: 'Usuario Almacén',
    username: 'almacen',
    email: 'almacen@iluro.example',
    phone: '+34 971 000 002',
    role: 'Almacén',
    department: 'Almacén principal',
    status: 'active',
    permissions: ['Registrar entradas', 'Registrar salidas', 'Exportar datos'],
    notes: 'Entradas, salidas, ajustes y recuentos en almacén.',
    lastAccess: 'Hoy, 09:01',
    createdAt: '2024-02-14',
  },
  {
    id: 'u-ventas',
    displayName: 'Usuario Ventas',
    username: 'ventas',
    email: 'ventas@iluro.example',
    phone: '+34 971 000 003',
    role: 'Ventas',
    department: 'Comercial B2B',
    status: 'active',
    permissions: ['Gestionar pedidos', 'Registrar salidas'],
    notes: 'Consulta de stock, reservas y seguimiento de clientes profesionales.',
    lastAccess: 'Hoy, 08:47',
    createdAt: '2024-03-05',
  },
  {
    id: 'u-exterior',
    displayName: 'Usuario Preparación',
    username: 'preparacion',
    email: 'preparacion@iluro.example',
    phone: '+34 971 000 004',
    role: 'Preparación',
    department: 'Preparación de pedidos',
    status: 'active',
    permissions: ['Registrar entradas', 'Registrar salidas'],
    notes: 'Preparación de referencias y expediciones.',
    lastAccess: 'Ayer, 16:40',
    createdAt: '2024-04-18',
  },
  {
    id: 'u-recepcion',
    displayName: 'Usuario Entradas',
    username: 'recepcion',
    email: 'recepcion@iluro.example',
    phone: '+34 971 000 005',
    role: 'Entradas',
    department: 'Muelle de entrada',
    status: 'inactive',
    permissions: ['Registrar entradas', 'Confirmar OCR'],
    notes: 'Cuenta desactivada temporalmente · apoyo en expedición.',
    lastAccess: '12 feb, 09:15',
    createdAt: '2024-06-01',
  },
]

export function loadAppUsers(): AppUser[] {
  if (typeof window === 'undefined') return DEFAULT_APP_USERS
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_APP_USERS
    const parsed = JSON.parse(raw) as AppUser[]
    return parsed.length > 0 ? parsed.map(user => ({
      ...user,
      role: String(user.role) === 'Planta exterior' ? 'Preparación' : String(user.role) === 'Recepción' ? 'Entradas' : user.role,
      department: user.department === 'Mostrador' ? 'Comercial B2B' : user.department === 'Invernadero A' ? 'Preparación de pedidos' : user.department,
      permissions: user.permissions.map(permission => permission === 'Gestionar reservas' ? 'Gestionar pedidos' : permission),
    })) : DEFAULT_APP_USERS
  } catch {
    return DEFAULT_APP_USERS
  }
}

export function saveAppUsers(users: AppUser[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
}

export function createEmptyUser(): Omit<AppUser, 'id' | 'createdAt' | 'lastAccess'> {
  return {
    displayName: '',
    username: '',
    email: '',
    phone: '',
    role: 'Almacén',
    department: '',
    status: 'active',
    permissions: ['Registrar entradas'],
    notes: '',
  }
}

export function slugUsername(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
}

export function userInitials(user: Pick<AppUser, 'displayName'>) {
  if (user.displayName.startsWith('Usuario ')) {
    const part = user.displayName.replace('Usuario ', '')
    return part
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('')
  }
  return getInitials(user.displayName)
}

export function defaultPermissionsForRole(role: UserRole): string[] {
  switch (role) {
    case 'Administrador':
      return ['Ver márgenes', 'Gestionar usuarios', 'Confirmar OCR', 'Exportar datos', 'Editar procedencias']
    case 'Almacén':
      return ['Registrar entradas', 'Registrar salidas', 'Exportar datos']
    case 'Ventas':
      return ['Gestionar pedidos', 'Registrar salidas']
    case 'Preparación':
      return ['Registrar entradas', 'Registrar salidas']
    case 'Entradas':
      return ['Registrar entradas', 'Confirmar OCR']
    default:
      return []
  }
}
