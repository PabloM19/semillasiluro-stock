import { ILURO_SUPPLIER, movements, products, reservations, stockTotals, warehouseLocation, type Movement, type Product, type Procedencia, type Reservation } from './demo-data'

export type StockWorkspace = {
  products: Product[]
  movements: Movement[]
  reservations: Reservation[]
  documents: string[]
}

export type StockEntry = {
  productId?: string
  name: string
  category: string
  location: string
  quantity: number
  supplier: string
  lot: string
  cost?: string
  barcode?: string
  phytosanitaryPassport?: string
}

export type OrderDraft = {
  reference: string
  client: string
  expiresOn: string
  date: string
  notes: string
  lines: { productId: string; quantity: number }[]
}

export type StockMovementKind = 'Salida' | 'Merma' | 'Inmovilizado' | 'Liberación'

export const INITIAL_STOCK: StockWorkspace = { products, movements, reservations, documents: [] }
const STORAGE_KEY = 'iluro-stock-workspace-v1'

export function loadStock(): StockWorkspace {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (saved && ['products','reservations','movements','documents'].every(key => Array.isArray(saved[key]))) {
      const workspace = saved as StockWorkspace
      return {
        ...workspace,
        products: workspace.products.map(product => ({
          ...product,
          location: warehouseLocation(product.location),
          category: ['Plantas de interior', 'Plantas de exterior'].includes(product.category) ? 'Plantas' : product.category,
          procedencias: product.procedencias.map(lot => ({
            ...lot,
            location: lot.location ? warehouseLocation(lot.location) : undefined,
          })),
        })),
      }
    }
  } catch { /* La sesión conserva los datos en memoria si no hay almacenamiento. */ }
  return INITIAL_STOCK
}

export function saveStock(state: StockWorkspace) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }
  catch { /* El estado sigue disponible hasta recargar. */ }
}

export function normalizeStockText(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim()
}

function positive(quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error('Introduce un número entero de formatos mayor que cero.')
}

function stamp() {
  const date = new Date()
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(date)
  return {
    day,
    label: new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' }).format(date),
  }
}

function log(product: Product, type: string, quantity: number, reason: string, user: string, tone: Movement['tone']): Movement {
  return { id: crypto.randomUUID(), product: product.name, type, quantity, reason, user, date: stamp().label, tone }
}

export function receiveStock(state: StockWorkspace, entries: StockEntry[], user: string, document?: string): StockWorkspace {
  const documentKey = document && normalizeStockText(document)
  if (documentKey && state.documents.includes(documentKey)) throw new Error('Este documento ya figura en las recepciones.')
  const stock = [...state.products]
  const recorded: Movement[] = []
  for (const entry of entries) {
    positive(entry.quantity)
    if (!entry.name.trim() || !entry.location || !entry.category) throw new Error('Completa el producto, la familia y la ubicación.')
    const index = stock.findIndex(product => product.id === entry.productId)
    if (entry.productId && index < 0) throw new Error('La referencia ya no está en existencias.')
    const serial = crypto.randomUUID()
    const product = stock[index] ?? {
      id: serial, name: entry.name, category: entry.category, location: entry.location,
      internalCode: 'IL-N-' + serial.slice(0,8).toUpperCase(), procedencias: [],
    }
    const lot: Procedencia = {
      id: serial, supplier: entry.supplier || ILURO_SUPPLIER,
      cost: entry.cost || '', margin: '', physical: entry.quantity, reserved: 0, immobilized: 0,
      location: entry.location, lot: entry.lot || 'ENT-' + serial.slice(0,8).toUpperCase(), entryDate: stamp().day,
      barcode: entry.barcode || undefined, phytosanitaryPassport: entry.phytosanitaryPassport || undefined,
    }
    const updated = { ...product, procedencias: [...product.procedencias, lot] }
    if (index < 0) stock.unshift(updated)
    else stock[index] = updated
    recorded.unshift(log(product,'Entrada',entry.quantity,document || `Recepción manual · ${lot.lot}`,user,'in'))
  }
  return { ...state, products: stock, movements: [...recorded,...state.movements], documents: documentKey ? [...state.documents,documentKey] : state.documents }
}

function changeLots(product: Product, quantity: number, kind: StockMovementKind | 'Reserva'): Product {
  const total = stockTotals(product)
  const available = kind === 'Liberación' ? total.immobilized : total.available
  if (quantity > available) throw new Error(`Hay ${available} formatos ${kind === 'Liberación' ? 'inmovilizados' : 'disponibles'} para esta operación.`)
  let left = quantity
  const procedencias = product.procedencias.map(lot => {
    const stock = kind === 'Liberación' ? lot.immobilized : Math.max(0,lot.physical - lot.immobilized - lot.reserved)
    const used = Math.min(stock,left)
    if (!used) return lot
    left -= used
    if (kind === 'Reserva') return { ...lot, reserved: lot.reserved + used }
    if (kind === 'Inmovilizado') return { ...lot, immobilized: lot.immobilized + used }
    if (kind === 'Liberación') return { ...lot, immobilized: lot.immobilized - used }
    return { ...lot, physical: lot.physical - used }
  })
  return { ...product, procedencias }
}

export function moveStock(state: StockWorkspace, id: string, kind: StockMovementKind, quantity: number, reason: string, user: string): StockWorkspace {
  positive(quantity)
  const product = state.products.find(item => item.id === id)
  if (!product || !reason.trim()) throw new Error('Selecciona un producto e indica el motivo.')
  const updated = changeLots(product,quantity,kind)
  const outgoing = kind === 'Salida' || kind === 'Merma'
  const move = log(product,kind,outgoing ? -quantity : quantity,reason.trim(),user,outgoing ? 'out' : 'neutral')
  return { ...state, products: state.products.map(item=>item.id === id ? updated : item), movements: [move,...state.movements] }
}

export function reserveStock(state: StockWorkspace, reservation: Reservation, user: string): StockWorkspace {
  positive(reservation.quantity)
  const product = state.products.find(item => item.id === reservation.productId)
  if (!product) throw new Error('Selecciona una referencia disponible.')
  const updated = changeLots(product,reservation.quantity,'Reserva')
  return {
    ...state, products: state.products.map(item=>item.id === product.id ? updated : item),
    reservations: [reservation,...state.reservations],
    movements: [log(product,'Reserva',-reservation.quantity,reservation.orderReference ? `${reservation.orderReference} · ${reservation.client}` : reservation.client,user,'out'),...state.movements],
  }
}

export function reserveOrder(state: StockWorkspace, draft: OrderDraft, user: string): StockWorkspace {
  const reference = draft.reference.trim()
  const client = draft.client.trim()
  if (!reference || !client || !draft.expiresOn || !draft.lines.length) throw new Error('Completa el pedido y añade al menos una referencia.')
  if (state.reservations.some(line => line.orderReference && normalizeStockText(line.orderReference) === normalizeStockText(reference))) {
    throw new Error('Ya existe un pedido con esa referencia.')
  }

  const orderId = crypto.randomUUID()
  return draft.lines.reduce((current, line) => {
    const product = current.products.find(item => item.id === line.productId)
    if (!product) throw new Error('Una referencia del pedido ya no está disponible.')
    return reserveStock(current, {
      id: crypto.randomUUID(), orderId, orderReference: reference, client, product: product.name,
      productId: product.id, quantity: line.quantity, date: draft.date, expiresOn: draft.expiresOn,
      status: 'Activa', notes: draft.notes.trim(),
    }, user)
  }, state)
}

export function closeOrder(state: StockWorkspace, reservationId: string, operation: 'dispatch' | 'cancel', user: string): StockWorkspace {
  const selected = state.reservations.find(line => line.id === reservationId)
  if (!selected) throw new Error('El pedido ya no está disponible.')
  const lines = selected.orderId ? state.reservations.filter(line => line.orderId === selected.orderId) : [selected]
  if (lines.some(line => line.status !== 'Activa' && line.status !== 'Vencida')) throw new Error('Este pedido ya está cerrado.')

  const products = [...state.products]
  const movements: Movement[] = []
  for (const line of lines) {
    positive(line.quantity)
    const index = products.findIndex(item => item.id === line.productId)
    const product = products[index]
    if (!product || stockTotals(product).reserved < line.quantity) {
      throw new Error(`Revisa el stock reservado de «${line.product}» antes de cerrar el pedido.`)
    }

    let remaining = line.quantity
    const procedencias = product.procedencias.map(lot => {
      const quantity = Math.min(remaining, lot.reserved)
      remaining -= quantity
      return quantity ? {
        ...lot, reserved: lot.reserved - quantity,
        physical: operation === 'dispatch' ? lot.physical - quantity : lot.physical,
      } : lot
    })
    products[index] = { ...product, procedencias }
    const reason = `${operation === 'dispatch' ? 'Expedición' : 'Cancelación'} · ${line.orderReference || line.client}`
    movements.push(log(product, operation === 'dispatch' ? 'Salida' : 'Liberación de pedido',
      operation === 'dispatch' ? -line.quantity : line.quantity, reason, user, operation === 'dispatch' ? 'out' : 'neutral'))
  }

  const closedIds = new Set(lines.map(line => line.id))
  return {
    ...state, products, movements: [...movements, ...state.movements],
    reservations: state.reservations.map(line => closedIds.has(line.id)
      ? { ...line, status: operation === 'dispatch' ? 'Retirada' : 'Cancelada' }
      : line),
  }
}
