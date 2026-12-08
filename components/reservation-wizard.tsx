'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { stockTotals, type Product } from '@/lib/demo-data'
import { localDateISO } from '@/lib/reservation-expiry'
import { normalizeStockText, type OrderDraft } from '@/lib/stock-workspace'

type Props = {
  onClose: () => void
  products: Product[]
  onCreate: (draft: OrderDraft) => boolean
}

export function ReservationWizard({ onClose, onCreate, products }: Props) {
  const [lines, setLines] = useState<OrderDraft['lines']>([])
  const [query, setQuery] = useState('')
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [error, setError] = useState('')
  const [defaultDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 7)
    return localDateISO(date)
  })
  const options = products.filter(product =>
    normalizeStockText([product.name, product.reference, product.internalCode].join(' ')).includes(normalizeStockText(query)),
  )
  const selected = products.find(product => product.id === productId)
  const staged = lines.find(line => line.productId === productId)?.quantity ?? 0
  const available = selected ? stockTotals(selected).available - staged : 0

  function addLine() {
    const amount = Number(quantity)
    if (!selected || !Number.isSafeInteger(amount) || amount < 1 || amount > available) {
      setError('Selecciona una referencia y una cantidad disponible.')
      return
    }

    setLines(current => staged
      ? current.map(line => line.productId === productId ? { ...line, quantity: line.quantity + amount } : line)
      : [...current, { productId, quantity: amount }])
    setProductId('')
    setQuery('')
    setQuantity('1')
    setError('')
  }

  return (
    <form className="stock-movement-form" aria-labelledby="stock-order-title" onSubmit={(event) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      if (!lines.length || productId) {
        setError(productId ? 'Añade la referencia seleccionada al pedido.' : 'Añade al menos una referencia al pedido.')
        return
      }
      const expiresOn = String(fields.get('deadline'))
      const date = new Date(`${expiresOn}T00:00:00`)
      const label = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(date)
      if (onCreate({
        reference: String(fields.get('reference')), client: String(fields.get('client')),
        expiresOn, date: `Vence ${label}`, notes: String(fields.get('notes')), lines,
      })) onClose()
    }}>
      <h2 id="stock-order-title">Nuevo pedido B2B</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Referencia del pedido<input name="reference" placeholder="Ej. PED-1042" required maxLength={70} /></label>
        <label>Centro de jardinería o cliente profesional<input name="client" required maxLength={120} /></label>
        <label>Fecha límite de preparación<input name="deadline" type="date" defaultValue={defaultDate} required /></label>
        <label>Notas de expedición<input name="notes" placeholder="Ruta, transportista o recogida profesional" maxLength={160} /></label>
      </div>
      <fieldset className="grid gap-3 border-t border-[#cdd7c8] pt-3">
        <legend className="px-1 text-sm font-bold text-[#064b2e]">Referencias del pedido</legend>
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <label>Buscar en el catálogo<input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setProductId('') }} placeholder="Nombre o referencia" /></label>
          <label>Producto y formato<select value={productId} onChange={event => setProductId(event.target.value)}>
            <option value="">{options.length ? 'Selecciona un formato' : 'Sin coincidencias'}</option>
            {options.map(product => <option key={product.id} value={product.id}>
              {[product.reference || product.internalCode, product.name, product.format].filter(Boolean).join(' · ')}
            </option>)}
          </select></label>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label>Cantidad de formatos<input type="number" inputMode="numeric" min={1} value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
          <button type="button" className="stock-secondary inline-flex items-center gap-2" onClick={addLine}><Plus size={16} aria-hidden /> Añadir línea</button>
          {selected && <p className="text-sm text-[#4a594d]">{available} formatos disponibles</p>}
        </div>
        {lines.length > 0 && <ul className="divide-y divide-[#cdd7c8] rounded-lg border border-[#cdd7c8] bg-white px-3">
          {lines.map(line => {
            const product = products.find(item => item.id === line.productId)
            return <li key={line.productId} className="flex items-center justify-between gap-3 py-1 text-sm">
              <span>{product?.reference || product?.internalCode} · {product?.name} · <strong>{line.quantity}</strong></span>
              <button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-[#e8f1e4]" aria-label={`Quitar ${product?.name || 'línea'}`}
                onClick={() => setLines(current => current.filter(item => item.productId !== line.productId))}><X size={17} aria-hidden /></button>
            </li>
          })}
        </ul>}
      </fieldset>
      {error && <p role="alert" className="text-sm font-semibold text-[#8d392f]">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="stock-primary">Reservar pedido</button>
        <button type="button" className="stock-secondary" onClick={onClose}>Cerrar</button>
      </div>
    </form>
  )
}
