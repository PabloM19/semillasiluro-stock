'use client'

import { useState } from 'react'
import { stockTotals, type Product } from '@/lib/demo-data'
import type { StockMovementKind } from '@/lib/stock-workspace'

type Props = {
  products: Product[]
  onSave: (id: string, kind: StockMovementKind, quantity: number, reason: string) => boolean
  onClose: () => void
}

export function StockMovementForm({ products, onSave, onClose }: Props) {
  const [productId, setProductId] = useState('')
  const [kind, setKind] = useState<StockMovementKind>('Salida')
  const product = products.find(item => item.id === productId)
  const totals = product ? stockTotals(product) : null
  const limit = totals ? kind === 'Liberación' ? totals.immobilized : totals.available : undefined

  return (
    <form className="stock-movement-form" onSubmit={(event) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      if (onSave(productId, kind, Number(fields.get('quantity')), String(fields.get('reason') ?? ''))) onClose()
    }}>
      <h2>Registrar movimiento</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Producto<select aria-label="Producto" required value={productId} onChange={(event) => setProductId(event.target.value)}>
          <option value="">Selecciona referencia</option>
          {products.map(item => <option key={item.id} value={item.id}>{item.reference || item.internalCode} · {item.name}</option>)}
        </select></label>
        <label>Tipo<select aria-label="Tipo" value={kind} onChange={(event) => setKind(event.target.value as StockMovementKind)}>
          <option value="Salida">Salida sin pedido</option>
          <option value="Merma">Baja por incidencia</option>
          <option value="Inmovilizado">Bloquear lote para revisión</option>
          <option value="Liberación">Liberar stock en revisión</option>
        </select></label>
        <label>Cantidad<input aria-label="Cantidad" name="quantity" type="number" min="1" max={limit} step="1" required />
          {limit !== undefined && <small>{limit} formatos {kind === 'Liberación' ? 'inmovilizados' : 'disponibles'}</small>}
        </label>
        <label>Motivo<input name="reason" required maxLength={140} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="stock-primary">Guardar movimiento</button>
        <button type="button" className="stock-secondary" onClick={onClose}>Cancelar</button>
      </div>
    </form>
  )
}
