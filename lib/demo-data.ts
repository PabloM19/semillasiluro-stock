import catalogue from './iluro-catalogue.json'
import { reservationAlerts, type ReservationAlert } from './reservation-expiry'

export type LocationZone = 'Interior' | 'Exterior' | 'Cuarentena'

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
  status: 'Activa' | 'Vencida' | 'Retirada'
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

export type StatTone = 'up' | 'down' | 'neutral'

export type StatDelta = { change: string; tone: StatTone }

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
  deltas: {
    physical: StatDelta
    reserved: StatDelta
    immobilized: StatDelta
    available: StatDelta
    references: StatDelta
    low: StatDelta
    out: StatDelta
  }
  month: {
    entries: number
    exitsAndMermas: number
    entriesDeltaPct: number
    exitsDeltaPct: number
    mermasRecorded: number
    mermasPending: number
    movementChart: { label: string; value: number; entries: number; exits: number }[]
  }
  reservations: {
    active: number
    expiring: number
    alerts: ReservationAlert[]
    withdrawnMonth: number
    activeDelta: StatDelta
    expiringDelta: StatDelta
    withdrawnDelta: StatDelta
  }
  locations: { name: string; description: string; items: number; units: number; zone: LocationZone }[]
  tasks: { ocrLines: number; pendingMermas: number }
}

export const iluroFamilies = catalogue.families
export const ILURO_SUPPLIER = 'Semillas Iluro'

const LOCATION_META: Record<string, { description: string; zone: LocationZone }> = {
  'Invernadero': { description: 'Ubicación de prueba para plantíos y planta viva', zone: 'Interior' },
  'Zona de planta': { description: 'Ubicación de prueba para planta ornamental y frutales', zone: 'Exterior' },
  'Almacén principal': { description: 'Ubicación de prueba para semillas, bulbos y césped', zone: 'Interior' },
  'Cuarentena fitosanitaria': { description: 'Ubicación de prueba para lotes inmovilizados', zone: 'Cuarentena' },
}

export const iluroLocations = Object.keys(LOCATION_META)
export function locationZone(location: string): LocationZone {
  return LOCATION_META[location]?.zone ?? 'Interior'
}

function initialLocation(category: string) {
  if (['Plantíos', 'Orquídeas', 'Colección Hidropónica'].includes(category)) return 'Invernadero'
  if (['Plantas', 'Árboles frutales', 'Cactus y Suculentas', 'Bonsáis y Centros'].includes(category)) return 'Zona de planta'
  return 'Almacén principal'
}

export const products: Product[] = catalogue.products.map((item, index) => {
  const opening = [42, 18, 8, 24, 4, 0, 60, 16, 36, 12, 0, 7][index % 12]
  const immobilized = index === 12 ? 6 : 0
  return {
    ...item, internalCode: `IL-${item.id}`,
    location: immobilized ? 'Cuarentena fitosanitaria' : initialLocation(item.category),
    procedencias: [{
      id: `l-${item.id}`, supplier: ILURO_SUPPLIER, cost: '', margin: '',
      physical: opening, reserved: index === 0 ? 6 : index === 3 ? 3 : 0, immobilized,
      lot: `DEMO-${item.id}`, entryDate: '2026-12-03',
    }],
  }
})

export const CATALOG_PRODUCT_NAMES = products.map(product => product.name)

export const reservations: Reservation[] = [
  { id: 'r-il-1', productId: products[0].id, product: products[0].name, quantity: 6, client: 'Cliente de prueba 01', date: 'Vence 12 dic', expiresOn: '2026-12-12', status: 'Activa', notes: 'Ejemplo de reserva de formatos de plantío' },
  { id: 'r-il-2', productId: products[3].id, product: products[3].name, quantity: 3, client: 'Cliente de prueba 02', date: 'Vence 15 dic', expiresOn: '2026-12-15', status: 'Activa', notes: 'Recogida de demostración' },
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

function formatDelta(current: number, previous: number): StatDelta {
  const diff = current - previous
  const sign = diff > 0 ? '+' : ''
  return {
    change: `${sign}${diff}`,
    tone: diff > 0 ? 'up' : diff < 0 ? 'down' : 'neutral',
  }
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

  const entriesMonth = history.filter(m => m.type === 'Entrada').reduce((n,m)=>n+m.quantity,0)
  const exitsAndMermas = history.filter(m => ['Salida', 'Merma', 'Rotura'].includes(m.type)).reduce((n,m)=>n+Math.abs(m.quantity),0)
  const netStock = entriesMonth - exitsAndMermas

  const prevPhysical = physical - netStock
  const prevReserved = reserved - 11
  const prevImmobilized = immobilized - 24
  const prevAvailable = available - (netStock - 11 - 24)
  const prevReferences = references - 2
  const prevLow = low - 1
  const prevOut = out

  const activeReservations = commitments.filter((r) => r.status === 'Activa')
  const alerts = reservationAlerts(activeReservations)
  const withdrawnMonth = commitments.filter((r) => r.status === 'Retirada').length

  const mermasRecorded = history.filter((m) => m.type === 'Merma' || m.type === 'Rotura').reduce((s, m) => s + Math.abs(m.quantity), 0)
  const mermasPending = 0

  const locationStats = new Map<string, { items: number; units: number }>()
  stock.forEach(product => {
    const seen = new Set<string>()
    for (const lot of product.procedencias) {
      const location = lot.location || product.location
      const summary = locationStats.get(location) ?? { items: 0, units: 0 }
      summary.units += lot.physical
      if (!seen.has(location)) summary.items++
      seen.add(location)
      locationStats.set(location,summary)
    }
  })

  const locations = [...locationStats.entries()].map(([name, stats]) => ({
    name,
    description: LOCATION_META[name]?.description ?? 'Ubicación operativa',
    items: stats.items,
    units: stats.units,
    zone: LOCATION_META[name]?.zone ?? 'Interior',
  }))

  return {
    totals: { physical, reserved, immobilized, available, references, low, out },
    deltas: {
      physical: formatDelta(physical, prevPhysical),
      reserved: formatDelta(reserved, prevReserved),
      immobilized: formatDelta(immobilized, prevImmobilized),
      available: formatDelta(available, prevAvailable),
      references: formatDelta(references, prevReferences),
      low: formatDelta(low, prevLow),
      out: formatDelta(out, prevOut),
    },
    month: {
      entries: entriesMonth,
      exitsAndMermas,
      entriesDeltaPct: 18,
      exitsDeltaPct: 4,
      mermasRecorded,
      mermasPending,
      movementChart: [
        { label: 'oct', value: 124, entries: 82, exits: 42 },
        { label: 'nov', value: 158, entries: 96, exits: 62 },
        { label: 'dic', value: 141, entries: 88, exits: 53 },
        { label: 'ene', value: 172, entries: 108, exits: 64 },
        { label: 'feb', value: 198, entries: 118, exits: 80 },
        { label: 'mar', value: 224, entries: 134, exits: 90 },
      ],
    },
    reservations: {
      active: activeReservations.length,
      expiring: alerts.length,
      alerts,
      withdrawnMonth,
      activeDelta: formatDelta(activeReservations.length, activeReservations.length - 2),
      expiringDelta: formatDelta(alerts.length, alerts.length),
      withdrawnDelta: formatDelta(withdrawnMonth, withdrawnMonth - 2),
    },
    locations,
    tasks: { ocrLines: 0, pendingMermas: mermasPending },
  }
}
