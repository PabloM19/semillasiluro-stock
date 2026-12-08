import catalogue from './iluro-catalogue.json'
import { reservationAlerts, type ReservationAlert } from './reservation-expiry'

export type Procedencia = {
  id: string
  supplier: string
  cost: string
  margin: string
  physical: number
  reserved: number
  immobilized: number
  lot: string
  entryDate: string
  location?: string
  barcode?: string
  phytosanitaryPassport?: string
}

export type Product = {
  id: string
  name: string
  category: string
  location: string
  internalCode: string
  reference?: string
  subcategory?: string
  format?: string
  sourceUrl?: string
  procedencias: Procedencia[]
}

export type Reservation = {
  id: string
  productId?: string
  product: string
  quantity: number
  client: string
  date: string
  expiresOn?: string
  orderId?: string
  orderReference?: string
  status: 'Activa' | 'Vencida' | 'Retirada' | 'Cancelada'
  notes: string
}

export type Movement = {
  id: string
  product: string
  type: string
  quantity: number
  reason: string
  user: string
  date: string
  tone: 'in' | 'out' | 'neutral'
}

export type AppMetrics = {
  totals: {
    physical: number
    reserved: number
    immobilized: number
    available: number
    references: number
    low: number
    out: number
  }
  activity: { received: number; dispatched: number }
  reservationAlerts: ReservationAlert[]
  locations: ({ name: string; items: number; units: number; immobilized: number } & WarehouseZoneDisplay)[]
}

export const iluroFamilies = catalogue.families
export const ILURO_SUPPLIER = 'Semillas Iluro'

export const WAREHOUSE_ZONES = {
  dry: 'Semillas, bulbos y envasados',
  campaign: 'Plantíos de campaña',
  potted: 'Cactus y planta en maceta',
  review: 'Lotes en revisión',
} as const

type WarehouseZoneDisplay = {
  description: string
  photo?: { src: string; caption: string; fit?: 'contain' }
}

const LOCATION_META: Record<string, WarehouseZoneDisplay> = {
  [WAREHOUSE_ZONES.dry]: {
    description: 'Sobres, cajas y sacos de semillas y césped, bulbos y otros formatos envasados.',
    photo: { src: '/iluro/productos/4892.webp', caption: 'Caja de semilla de césped del catálogo', fit: 'contain' },
  },
  [WAREHOUSE_ZONES.campaign]: {
    description: 'Bandejas, packs y macetas de plantíos para la preparación de pedidos de campaña.',
    photo: { src: '/iluro/zonas/invernadero-iluro.webp', caption: 'Exterior del invernadero de Iluro' },
  },
  [WAREHOUSE_ZONES.potted]: {
    description: 'Cactus, suculentas, frutales y planta ornamental en maceta, bandeja o expositor.',
    photo: { src: '/iluro/zonas/cactus-iberflora.webp', caption: 'Cactus y suculentas de Iluro en Iberflora' },
  },
  [WAREHOUSE_ZONES.review]: { description: 'Espacio para lotes separados físicamente y pendientes de revisión.' },
}

const previousLocations: Record<string, string> = {
  'Invernadero': WAREHOUSE_ZONES.campaign,
  'Plantíos y planta viva': WAREHOUSE_ZONES.campaign,
  'Zona de planta': WAREHOUSE_ZONES.potted,
  'Planta ornamental y frutales': WAREHOUSE_ZONES.potted,
  'Almacén principal': WAREHOUSE_ZONES.dry,
  'Semillas y formatos envasados': WAREHOUSE_ZONES.dry,
  'Cuarentena fitosanitaria': WAREHOUSE_ZONES.review,
  'Stock en revisión': WAREHOUSE_ZONES.review,
}

export const iluroLocations = Object.keys(LOCATION_META)
export function warehouseLocation(location: string) {
  return previousLocations[location] ?? location
}

function initialLocation(category: string) {
  if (category === 'Plantíos') return WAREHOUSE_ZONES.campaign
  if ([
    'Plantas', 'Árboles frutales', 'Cactus y Suculentas', 'Bonsáis y Centros',
    'Orquídeas', 'Terrarios', 'Colección Hidropónica',
  ].includes(category)) return WAREHOUSE_ZONES.potted
  return WAREHOUSE_ZONES.dry
}

export const products: Product[] = catalogue.products.map((item, index) => {
  const opening = [42, 18, 8, 24, 4, 0, 60, 16, 36, 12, 0, 7][index % 12]
  const immobilized = index === 12 ? 6 : 0
  return {
    ...item, internalCode: `IL-${item.id}`,
    location: immobilized ? WAREHOUSE_ZONES.review : initialLocation(item.category),
    procedencias: [{
      id: `l-${item.id}`, supplier: ILURO_SUPPLIER, cost: '', margin: '',
      physical: opening, reserved: index === 0 ? 6 : index === 3 ? 3 : 0, immobilized,
      lot: `DEMO-${item.id}`, entryDate: '2026-12-03',
    }],
  }
})

export const CATALOG_PRODUCT_NAMES = products.map(product => product.name)

export const reservations: Reservation[] = [
  { id: 'r-il-1', productId: products[0].id, product: products[0].name, quantity: 6, client: 'Centro de jardinería de prueba 01', orderReference: 'B2B-DEMO-01', date: 'Vence 12 dic', expiresOn: '2026-12-12', status: 'Activa', notes: 'Ejemplo de reserva de formatos de plantío' },
  { id: 'r-il-2', productId: products[3].id, product: products[3].name, quantity: 3, client: 'Centro de jardinería de prueba 02', orderReference: 'B2B-DEMO-02', date: 'Vence 15 dic', expiresOn: '2026-12-15', status: 'Activa', notes: 'Recogida de demostración' },
]

export const movements: Movement[] = [
  { id: 'm-il-1', product: products[0].name, type: 'Reserva', quantity: -6, reason: 'Reserva de demostración', user: 'Equipo de almacén', date: '4 dic, 09:10', tone: 'out' },
  { id: 'm-il-2', product: products[3].name, type: 'Reserva', quantity: -3, reason: 'Reserva de demostración', user: 'Equipo de almacén', date: '4 dic, 09:05', tone: 'out' },
  { id: 'm-il-3', product: products[12].name, type: 'Inmovilizado', quantity: 6, reason: 'Lote de prueba en cuarentena', user: 'Equipo de almacén', date: '3 dic, 16:40', tone: 'neutral' },
  { id: 'm-il-4', product: products[1].name, type: 'Entrada', quantity: 18, reason: 'Apertura de inventario de demostración', user: 'Equipo de almacén', date: '3 dic, 10:24', tone: 'in' },
]

export type ActivityLogEntry = {
  id: string
  date: string
  time: string
  user: string
  role: string
  action: string
  detail: string
  module: string
}

export const activityLog: ActivityLogEntry[] = []

export function stockTotals(p: Product) {
  const physical = p.procedencias.reduce((s, x) => s + x.physical, 0)
  const reserved = p.procedencias.reduce((s, x) => s + x.reserved, 0)
  const immobilized = p.procedencias.reduce((s, x) => s + x.immobilized, 0)
  const available = physical - reserved - immobilized
  return { physical, reserved, immobilized, available }
}

export function productStatus(p: Product) {
  const { available } = stockTotals(p)
  if (available <= 0) return 'Agotado'
  if (available <= 8) return 'Stock bajo'
  return 'En stock'
}

export function computeAppMetrics(stock = products, history = movements, commitments = reservations): AppMetrics {
  let physical = 0
  let reserved = 0
  let immobilized = 0
  let available = 0
  let low = 0
  let out = 0

  stock.forEach((p) => {
    const t = stockTotals(p)
    physical += t.physical
    reserved += t.reserved
    immobilized += t.immobilized
    available += t.available
    const s = productStatus(p)
    if (s === 'Stock bajo') low++
    if (s === 'Agotado') out++
  })

  const references = stock.length

  const received = history.filter(move => move.type === 'Entrada').reduce((total, move) => total + move.quantity, 0)
  const dispatched = history.filter(move => move.type === 'Salida').reduce((total, move) => total + Math.abs(move.quantity), 0)

  const locationStats = new Map<string, { items: number; units: number; immobilized: number }>()
  stock.forEach(product => {
    const seen = new Set<string>()
    for (const lot of product.procedencias) {
      const location = lot.location || product.location
      const summary = locationStats.get(location) ?? { items: 0, units: 0, immobilized: 0 }
      summary.units += lot.physical
      summary.immobilized += lot.immobilized
      if (!seen.has(location)) summary.items++
      seen.add(location)
      locationStats.set(location,summary)
    }
  })

  const names = new Set([...iluroLocations, ...locationStats.keys()])
  const locations = [...names].map(name => ({
    name,
    ...(LOCATION_META[name] ?? { description: 'Ubicación de almacén.' }),
    ...(locationStats.get(name) ?? { items: 0, units: 0, immobilized: 0 }),
  }))

  return {
    totals: { physical, reserved, immobilized, available, references, low, out },
    activity: { received, dispatched },
    reservationAlerts: reservationAlerts(commitments),
    locations,
  }
}
