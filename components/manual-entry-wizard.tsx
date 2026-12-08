'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Leaf, Search, Sparkles } from 'lucide-react'
import { iluroFamilies, iluroLocations, ILURO_SUPPLIER, type Product } from '@/lib/demo-data'
import { type StockEntry } from '@/lib/stock-workspace'
import { getProductImage } from '@/lib/media'

type ManualEntryWizardProps = {
  onComplete: (entry: StockEntry) => boolean
  products: Product[]
  initialQuery?: string
  createOnly?: boolean
}

const CATEGORIES = iluroFamilies.map(family => family.name)
const LOCATIONS = iluroLocations
const SUPPLIERS = [ILURO_SUPPLIER]

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function levenshtein(a: string, b: string) {
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m
  const row = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    let prev = i - 1
    row[0] = i
    for (let j = 1; j <= n; j++) {
      const tmp = row[j]
      row[j] = a[i - 1] === b[j - 1] ? prev : Math.min(prev, row[j], row[j - 1]) + 1
      prev = tmp
    }
  }
  return row[n]
}

function scoreMatch(query: string, name: string) {
  const q = normalize(query)
  const n = normalize(name)
  if (!q) return 0
  if (q === n) return 1
  if (n.startsWith(q) || n.includes(` ${q}`) || n.includes(q)) return 0.9
  if (q.includes(n)) return 0.82
  const candidates = [n, ...n.split(' ').filter((token) => token.length >= 3)]
  return Math.max(
    ...candidates.map((candidate) => {
      const dist = levenshtein(q, candidate)
      return 1 - dist / Math.max(q.length, candidate.length)
    }),
  )
}

function findSuggestion(query: string, products: Product[]): Product | null {
  const q = normalize(query)
  if (q.length < 3) return null
  const ranked = products
    .map((p) => ({ p, score: [p.reference,p.internalCode].some(value => value && normalize(value).includes(q)) ? 1 : scoreMatch(query,p.name) }))
    .sort((a, b) => b.score - a.score)
  const best = ranked[0]
  if (!best) return null
  if (best.score >= 0.99) return null
  if (best.score >= 0.58) return best.p
  return null
}

function exactProduct(query: string, products: Product[]) {
  const q = normalize(query)
  return products.find((p) => [p.name,p.reference,p.internalCode].some(value => value && normalize(value) === q)) ?? null
}

export function ManualEntryWizard({ onComplete, products, initialQuery = '', createOnly = false }: ManualEntryWizardProps) {
  const [step, setStep] = useState(1)
  const [query, setQuery] = useState(initialQuery)
  const [selected, setSelected] = useState<Product | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [suggestion, setSuggestion] = useState<Product | null>(null)
  const [newName, setNewName] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0] ?? 'Plantas de exterior')
  const [location, setLocation] = useState(LOCATIONS[0] ?? 'Invernadero A')
  const [quantity, setQuantity] = useState('12')
  const [supplier, setSupplier] = useState(SUPPLIERS[0] ?? '')
  const [lot, setLot] = useState('')
  const [cost, setCost] = useState('')
  const [barcode, setBarcode] = useState('')
  const [phytosanitaryPassport, setPhytosanitaryPassport] = useState('')
  const [error, setError] = useState('')

  const speciesName = selected?.name ?? newName
  const totalSteps = 3

  useEffect(() => {
    if (!initialQuery) return
    setQuery(initialQuery)
    setSelected(null)
    setIsNew(false)
    setStep(1)
  }, [initialQuery])

  const matches = useMemo(() => {
    const q = normalize(query)
    if (q.length < 1) return products.slice(0, 6)
    return products
      .map((p) => ({ p, score: [p.reference,p.internalCode].some(value => value && normalize(value).includes(q)) ? 1 : scoreMatch(query,p.name) }))
      .filter((x) => x.score > 0.35)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.p)
  }, [query, products])

  const pickExisting = (product: Product) => {
    setSelected(product)
    setIsNew(false)
    setQuery(product.name)
    setNewName('')
    setSuggestion(null)
    setError('')
    setLocation(product.location)
    setCategory(product.category)
    const origin = product.procedencias[0]
    setCost(origin?.cost.replace(' €', '') ?? '')
    setLot('')
    setBarcode(origin?.barcode ?? '')
    setPhytosanitaryPassport(origin?.phytosanitaryPassport ?? '')
  }

  const goNextFromSpecies = () => {
    const typed = query.trim()
    if (!typed && !selected) {
      setError('Escribe o elige un producto para continuar.')
      return
    }

    if (selected && normalize(selected.name) === normalize(typed || selected.name)) {
      setError('')
      setStep(2)
      return
    }

    const exact = createOnly ? null : exactProduct(typed, products)
    if (exact) {
      pickExisting(exact)
      setStep(2)
      return
    }

    const maybe = createOnly ? null : findSuggestion(typed, products)
    if (maybe && normalize(maybe.name) !== normalize(typed)) {
      setSuggestion(maybe)
      setNewName(typed)
      return
    }

    setSelected(null)
    setIsNew(true)
    setNewName(typed)
    setCategory(CATEGORIES[0] ?? 'Plantas de exterior')
    setLocation(LOCATIONS[0] ?? 'Invernadero A')
    setError('')
    setStep(2)
  }

  const acceptSuggestion = () => {
    if (!suggestion) return
    pickExisting(suggestion)
    setStep(2)
  }

  const rejectSuggestion = () => {
    setSelected(null)
    setIsNew(true)
    setNewName(query.trim())
    setSuggestion(null)
    setCategory(CATEGORIES[0] ?? 'Plantas de exterior')
    setLocation(LOCATIONS[0] ?? 'Invernadero A')
    setError('')
    setStep(2)
  }

  const goNextFromDetails = () => {
    const qty = Number(quantity)
    if (!Number.isSafeInteger(qty) || qty <= 0) {
      setError('Indica una cantidad válida.')
      return
    }
    if (!supplier) {
      setError('Elige un proveedor.')
      return
    }
    if (isNew && !newName.trim()) {
      setError('Pon un nombre a la nueva referencia.')
      return
    }
    setError('')
    setStep(3)
  }

  const resetWizard = () => {
    setStep(1)
    setQuery('')
    setSelected(null)
    setIsNew(false)
    setSuggestion(null)
    setNewName('')
    setQuantity('12')
    setLot('')
    setCost('')
    setBarcode('')
    setPhytosanitaryPassport('')
    setError('')
    setCategory(CATEGORIES[0] ?? 'Plantas de exterior')
    setLocation(LOCATIONS[0] ?? 'Invernadero A')
    setSupplier(SUPPLIERS[0] ?? '')
  }

  const confirm = () => {
    const qty = Number(quantity)
    if (onComplete({
      productId: selected?.id, name: speciesName.trim(), category, location,
      quantity: qty, supplier, lot: lot.trim(), cost: cost.trim(),
      barcode: barcode.trim(), phytosanitaryPassport: phytosanitaryPassport.trim(),
    })) resetWizard()
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e4e4ea] bg-white">
      <div className="border-b border-[#ececf1] bg-[#f2f5ee] px-5 py-5 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#064b2e]">Sin documento</p>
        <h2 className="mt-1 text-lg font-semibold text-[#093d28]">Registrar entrada a mano</h2>
        <p className="mt-1 text-sm text-[#4a594d]">
          Elige un producto del catálogo o registra uno nuevo en tres pasos.
        </p>
      </div>

      <div className="flex gap-2 border-b border-[#e6eedb] px-5 py-4 sm:px-6">
        {['Producto', isNew ? 'Ficha y lote' : 'Lote y cantidad', 'Confirmar'].map((label, i) => {
          const n = i + 1
          const active = step === n
          const done = step > n
          return (
            <div key={label} className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  done ? 'bg-[#07653c] text-white' : active ? 'bg-[#e8f1e4] text-[#07653c]' : 'bg-[#f0f4f0] text-[#4a594d]'
                }`}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} /> : n}
              </span>
              <span className={`truncate text-xs font-medium ${active ? 'text-[#093d28]' : 'text-[#4a594d]'}`}>{label}</span>
            </div>
          )
        })}
      </div>

      <div className="px-5 py-5 sm:px-6">
        {step === 1 && (
          <div>
            <label className="text-sm font-medium">¿Qué producto entra?</label>
            <div className="relative mt-2">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6d826f]" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSelected(null)
                  setIsNew(false)
                  setError('')
                }}
                placeholder="Busca en el catálogo o escribe un nombre nuevo…"
                className="h-11 w-full rounded-xl border border-[#cdd7c8] bg-white pl-10 pr-3 text-sm outline-none focus:border-[#8bb795]"
              />
            </div>
            <p className="mt-2 text-xs text-[#4a594d]">Si ya existe, selecciónala. Si no, continúa y la crearemos.</p>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {matches.map((p) => {
                const active = selected?.id === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => pickExisting(p)}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      active ? 'border-[#07653c] bg-[#edf5ed]' : 'border-[#e6eedb] bg-white hover:border-[#b8d7bd]'
                    }`}
                  >
                    <img src={getProductImage(p.id)} alt="" className="size-10 rounded-lg object-cover" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-[#4a594d]">
                        {p.category} · {p.reference || p.internalCode}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            {query.trim() && !selected && !exactProduct(query, products) && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-dashed border-[#d8eadb] bg-[#f0f3e7] px-3 py-3 text-sm text-[#064b2e]">
                <Sparkles className="mt-0.5 size-4 shrink-0" />
                <span>
                  No hay coincidencia exacta. Si continúas se dará de alta <b>«{query.trim()}»</b> como producto nuevo.
                </span>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {isNew && (
              <>
                <Field label="Nombre del producto">
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Categoría">
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            {!isNew && selected && (
              <div className="sm:col-span-2 flex items-center gap-3 rounded-xl bg-[#f0f3e7] px-3 py-3">
                <img src={getProductImage(selected.id)} alt="" className="size-11 rounded-lg object-cover" />
                <div>
                  <p className="text-sm font-medium">{selected.name}</p>
                  <p className="text-xs text-[#4a594d]">
                    {selected.internalCode} · ficha existente
                  </p>
                </div>
              </div>
            )}
            <Field label="Cantidad de formatos">
              <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Ubicación">
              <select value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass}>
                {LOCATIONS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </Field>
            <Field label="Proveedor">
              <select
                value={supplier}
                onChange={(e) => {
                  const next = e.target.value
                  setSupplier(next)
                  const origin = selected?.procedencias.find((pr) => pr.supplier === next)
                  if (origin) {
                    setCost(origin.cost.replace(' €', ''))
                    setLot(origin.lot)
                    setBarcode(origin.barcode ?? '')
                    setPhytosanitaryPassport(origin.phytosanitaryPassport ?? '')
                  }
                }}
                className={inputClass}
              >
                {SUPPLIERS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Lote / albarán">
              <input value={lot} onChange={(e) => setLot(e.target.value)} placeholder="IL-DEMO-001" className={inputClass} />
            </Field>
            <Field label="Coste unitario (€)">
              <input value={cost} onChange={(e) => setCost(e.target.value)} placeholder="4,80" className={inputClass} />
            </Field>
            <Field label="Código de barras">
              <input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="8437000142001" className={inputClass} />
            </Field>
            <Field label="Pasaporte fitosanitario">
              <input
                value={phytosanitaryPassport}
                onChange={(e) => setPhytosanitaryPassport(e.target.value)}
                placeholder="Si figura en el lote"
                className={inputClass}
              />
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="rounded-xl border border-[#e6eedb] bg-[#f4f7f0] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#4a594d]">Resumen de la entrada</p>
            <ul className="mt-3 space-y-2 text-sm text-[#4a574d]">
              <li>
                <b>Producto:</b> {speciesName} {isNew ? <span className="text-[#07653c]">(nueva)</span> : null}
              </li>
              {isNew && (
                <li>
                  <b>Categoría:</b> {category}
                </li>
              )}
              <li>
                <b>Cantidad:</b> {quantity} uds. → {location}
              </li>
              <li>
                <b>Proveedor:</b> {supplier}
              </li>
              <li>
                <b>Lote:</b> {lot || 'Sin lote'}
              </li>
              <li>
                <b>Coste:</b> {cost ? `${cost} €` : 'Sin indicar'}
              </li>
              <li>
                <b>Código de barras:</b> {barcode || 'Sin indicar'}
              </li>
              <li>
                <b>Pasaporte fitosanitario:</b> {phytosanitaryPassport || 'Sin indicar'}
              </li>
            </ul>
            <p className="mt-3 text-xs text-[#4a594d]">La entrada actualiza las existencias de este navegador.</p>
          </div>
        )}

        {error && <p className="mt-4 rounded-xl bg-[#fde3e0] px-3 py-2 text-sm text-[#c55f58]">{error}</p>}

        <div className="mt-5 flex items-center gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => {
                setError('')
                setStep((s) => s - 1)
              }}
              className="inline-flex items-center gap-1 rounded-xl border px-4 py-2.5 text-sm font-medium text-[#4a594d] hover:bg-[#f0f3e7]"
            >
              <ChevronLeft className="size-4" />
              Atrás
            </button>
          )}
          {step < totalSteps ? (
            <button
              type="button"
              onClick={step === 1 ? goNextFromSpecies : goNextFromDetails}
              className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[#07653c] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#064b2e]"
            >
              Continuar
              <ChevronRight className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={confirm}
              className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#07653c] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#064b2e]"
            >
              <Leaf className="size-4" />
              Confirmar entrada
            </button>
          )}
        </div>
      </div>

      {suggestion && (
        <div className="fixed inset-0 z-[190] flex items-end justify-center p-4 sm:items-center">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Cerrar" onClick={() => setSuggestion(null)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a594d]">Coincidencia encontrada</p>
            <h3 className="mt-2 text-lg font-semibold text-[#093d28]">¿No querrás decir «{suggestion.name}»?</h3>
            <p className="mt-2 text-sm text-[#4a594d]">
              Has escrito «{query.trim()}» y se parece a un producto que ya está en el catálogo.
            </p>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#f0f3e7] p-3">
              <img src={getProductImage(suggestion.id)} alt="" className="size-12 rounded-lg object-cover" />
              <div>
                <p className="text-sm font-medium">{suggestion.name}</p>
                <p className="text-xs text-[#4a594d]">{suggestion.internalCode}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={acceptSuggestion}
                className="flex-1 rounded-xl bg-[#07653c] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#064b2e]"
              >
                Sí, es esa
              </button>
              <button
                type="button"
                onClick={rejectSuggestion}
                className="flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium text-[#4a594d] hover:bg-[#f0f3e7]"
              >
                No, es una nueva
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <div className="mt-2">{children}</div>
    </label>
  )
}

const inputClass =
  'h-10 w-full rounded-xl border border-[#cdd7c8] bg-white px-3 text-sm outline-none focus:border-[#8bb795]'
