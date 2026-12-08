'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Download,
  Ellipsis,
  FileText,
  Grid2X2,
  Leaf,
  List,
  Lock,
  MapPin,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  Tag,
  TrendingUp,
  Truck,
  X,
  Bookmark,
} from 'lucide-react'
import { ReceptionWizard } from '@/components/reception-wizard'
import { AppPreferencesProvider, useAppPreferences } from '@/components/app-preferences-provider'
import { GuidedTour, HelpCenter } from '@/components/help-center'
import { LoginScreen } from '@/components/login-screen'
import { StockPortalHeader } from '@/components/stock-portal-header'
import { StockPortalDrawer, StockPortalSidebar } from '@/components/stock-portal-sidebar'
import { SettingsView } from '@/components/settings-view'
import { UsersPanel } from '@/components/users-panel'
import { ManualEntryWizard } from '@/components/manual-entry-wizard'
import { ReservationWizard } from '@/components/reservation-wizard'
import { tutorialSteps, type HelpTopic } from '@/lib/help-content'
import {
  activityLog,
  iluroFamilies,
  computeAppMetrics,
  locationZone,
  productStatus,
  products,
  stockTotals,
  type ActivityLogEntry,
  type AppMetrics,
  type LocationZone,
  type Movement,
  type Product,
  type Procedencia,
  type Reservation,
} from '@/lib/demo-data'
import { expiryStatus } from '@/lib/reservation-expiry'
import { getLocationImage, getProductImage } from '@/lib/media'

import { INITIAL_STOCK, loadStock, saveStock, moveStock, receiveStock, reserveStock, normalizeStockText, type StockEntry, type StockWorkspace } from '@/lib/stock-workspace'
import { StockMovementForm } from '@/components/stock-movement-form'
import type { ParsedAlbaran } from '@/lib/parse-albaran-pdf'

export default function Page() {
  return (
    <AppPreferencesProvider>
      <PageShell />
    </AppPreferencesProvider>
  )
}

function PageShell() {
  const { session } = useAppPreferences()
  if (!session.isLoggedIn) return <LoginScreen />
  return <PageContent />
}

function PageContent() {
  const { preferences, profile } = useAppPreferences()
  const isAdmin = profile.role === 'Administrador'
  const [active, setActive] = useState('Resumen')
  const [recordId, setRecordId] = useState<string | null>(null)
  const drawerRef = useRef<HTMLDialogElement>(null)
  const [stock, setStock] = useState<StockWorkspace>(INITIAL_STOCK)
  const [family, setFamily] = useState('')
  const [createOnly, setCreateOnly] = useState(false)
  const [movementForm, setMovementForm] = useState(false)
  useEffect(() => setStock(loadStock()), [])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('Todos')
  const [zoneFilter, setZoneFilter] = useState<'Todas' | LocationZone>('Todas')
  const [selected, setSelected] = useState<string[]>([])
  const [grid, setGrid] = useState(preferences.defaultInventoryView === 'grid')
  const [notice, setNotice] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [quickSearch, setQuickSearch] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const [helpTopicId, setHelpTopicId] = useState<string | null>(null)
  const [tutorialActive, setTutorialActive] = useState(false)
  const [tutorialStep, setTutorialStep] = useState(0)

  useEffect(() => {
    if (recordId) document.getElementById('stock-selected-record')?.focus()
  }, [recordId])

  const filtered = useMemo(() => stock.products.filter(item => {
    if (active === 'Existencias' && recordId && item.id !== recordId) return false
    const status = productStatus(item)
    const zones = item.procedencias.map(lot=>locationZone(lot.location || item.location))
    const details = normalizeStockText([
      item.name,item.category,item.subcategory,item.format,item.location,item.reference,item.internalCode,
      ...item.procedencias.flatMap(lot=>[lot.supplier,lot.lot,lot.barcode,lot.phytosanitaryPassport,lot.location]),
    ].join(' '))
    return normalizeStockText(query).split(/\s+/).every(word => details.includes(word)) &&
      (filter === 'Todos' || status === filter) && (zoneFilter === 'Todas' || zones.includes(zoneFilter)) &&
      (!family || item.category === family)
  }), [stock.products,active,recordId,query,filter,zoneFilter,family])

  const quickResults = useMemo(() => {
    const term = normalizeStockText(quickSearch)
    if (term.length < 2) return []
    return stock.products.filter(item=>normalizeStockText([item.name,item.reference,item.internalCode].join(' ')).includes(term)).slice(0,5)
  }, [stock.products,quickSearch])

  const metrics = useMemo(() => computeAppMetrics(stock.products,stock.movements,stock.reservations), [stock])
  const totals = metrics.totals

  const select = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const go = (label: string, id?: string) => {
    setActive(label)
    setRecordId(id ?? null)
    setExpanded(null)
    setQuery('')
    setFilter('Todos')
    setFamily('')
    setCreateOnly(false)
    setMovementForm(false)
    setZoneFilter('Todas')
    setSelected([])
    window.scrollTo({ top: 0 })
  }
  const action = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3000)
  }

  const updateStock = (change: (current: StockWorkspace) => StockWorkspace, message: string) => {
    try {
      const updated = change(stock)
      saveStock(updated)
      setStock(updated)
      action(message)
      return true
    } catch (issue) {
      action(issue instanceof Error ? issue.message : 'No se pudo registrar la operación.')
      return false
    }
  }

  const receiveEntry = (entry: StockEntry) => updateStock(
    current => receiveStock(current,[entry],profile.displayName), 'Entrada registrada en existencias.',
  )
  const receiveDocument = (document: ParsedAlbaran) => {
    const confirmed = document.lines.filter(line=>line.status === 'Confirmado' && line.qty > 0)
    const entries = confirmed.flatMap(line => {
      const product = stock.products.find(item => line.code
        ? normalizeStockText(item.reference || '') === normalizeStockText(line.code!)
        : item.id === line.matchedProductId)
      return product ? [{
        productId: product.id, name: product.name, category: product.category, location: product.location,
        quantity: line.qty, supplier: document.supplier, lot: document.albaranNumber === '—' ? '' : document.albaranNumber,
        barcode: line.barcode,
      }] : []
    })
    if (document.kind !== 'albaran' || !entries.length || entries.length !== confirmed.length) {
      action('Revisa las referencias del albarán antes de registrar la entrada.')
      return false
    }
    const key = document.albaranNumber !== '—' ? `${document.supplier} · ${document.albaranNumber}` : undefined
    return updateStock(current => receiveStock(current,entries,profile.displayName,key), 'Recepción registrada en existencias.')
  }

  const exportStock = () => {
    const rows = stock.products.filter(item=>selected.includes(item.id))
      .map(item=>[item.internalCode,item.reference || '',item.name,item.category,item.format || '',String(stockTotals(item).available)])
    const escape = (value: string) => '"' + (/^[=+@\-\t\r]/.test(value) ? "'" : '') + value.replaceAll('"','""') + '"'
    const csv = ['codigo_interno;referencia;producto;familia;formato;disponible',...rows.map(row=>row.map(escape).join(';'))].join('\r\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}))
    const link = document.createElement('a')
    link.href = url
    link.download = 'existencias-iluro.csv'
    link.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
    action('Existencias exportadas a CSV.')
  }

  const openHelp = () => {
    setHelpTopicId(null)
    setHelpOpen(true)
  }

  const goToTutorialStep = (index: number) => {
    setTutorialStep(index)
    const step = tutorialSteps[index]
    if (step) go(step.section)
  }

  const startTutorial = () => {
    setTutorialActive(true)
    goToTutorialStep(0)
  }

  const finishTutorial = () => {
    setTutorialActive(false)
    setTutorialStep(0)
    action('Tutorial completado. Puedes volver a iniciarlo desde Ayuda.')
  }

  const openHelpTopic = (topic: HelpTopic) => {
    setHelpOpen(false)
    go(topic.section)
  }

  const tourHighlightSection = tutorialActive ? tutorialSteps[tutorialStep]?.section ?? null : null

  return (
    <div className="stock-portal">
      <StockPortalHeader active={active} onOpenMenu={() => drawerRef.current?.showModal()} onNavigate={go} onHelp={openHelp}
        onNotice={action} searchValue={quickSearch} onSearch={setQuickSearch}
        searchResults={(closeSearch) => quickResults.length ? (
          <ul className="stock-search-results">
            {quickResults.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => {
                  go('Existencias')
                  setQuery(item.reference || item.internalCode)
                  setQuickSearch('')
                  closeSearch()
                }}>
                  <ProductThumb productId={item.id} className="size-9 rounded-lg" />
                  <span><strong>{item.name}</strong><small>{item.reference || item.internalCode}</small></span>
                  <span className="stock-search-count">{stockTotals(item).available} disp.</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="stock-search-empty">No se han encontrado referencias.</p>}
      />
      <div className="stock-workspace">
        <StockPortalSidebar active={active} isAdmin={isAdmin} onNavigate={go} onHelp={openHelp} />
        <main id="contenido-stock" className="stock-wrap stock-content" tabIndex={-1}>
          <p className="stock-demo-notice"><strong>Demostración</strong> <span>Existencias y lotes de prueba.</span></p>
          {active === 'Resumen' && (
            <Overview go={go} metrics={metrics} stock={stock}
              onProduct={item => { go('Existencias', item.id); setGrid(false); setExpanded(item.id) }}
              onStockFilter={status => { go('Existencias'); setFilter(status) }} />
          )}
          {active === 'Existencias' && (
            <Inventory
              filtered={filtered}
              filter={filter}
              setFilter={setFilter}
              zoneFilter={zoneFilter}
              setZoneFilter={setZoneFilter}
              query={query}
              setQuery={setQuery}
              selected={selected}
              select={select}
              grid={grid}
              setGrid={setGrid}
              family={family}
              setFamily={setFamily}
              createProduct={() => { go('Recepción'); setCreateOnly(true) }}
              totals={totals}
              expanded={expanded}
              setExpanded={setExpanded}
              recordId={recordId}
              onClearRecord={() => go('Existencias')}
            />
          )}
          {active === 'Movimientos' && <>
            {movementForm && <StockMovementForm products={stock.products} onClose={() => setMovementForm(false)}
              onSave={(id,kind,qty,reason) => updateStock(current => moveStock(current,id,kind,qty,reason,profile.displayName),'Movimiento registrado.')} />}
            <Movements action={action} movements={stock.movements} metrics={metrics} openForm={() => setMovementForm(true)}
              recordId={recordId} onClearRecord={() => go('Movimientos')} />
          </>}
          {active === 'Reservas' && <ReservationsView action={action} reservations={stock.reservations} metrics={metrics} products={stock.products}
            recordId={recordId} onClearRecord={() => go('Reservas')}
            onReserve={reservation=>updateStock(current=>reserveStock(current,reservation,profile.displayName),'Reserva aplicada a existencias.')} />}
          {active === 'Recepción' && <Reception onEntry={receiveEntry} onDocument={receiveDocument} products={stock.products} createOnly={createOnly} />}
          {active === 'Ubicaciones' && <Locations action={action} locations={metrics.locations} />}
          {active === 'Informes' && <Reports action={action} metrics={metrics} />}
          {active === 'Usuarios' && isAdmin && <UsersPanel onNotice={action} />}
          {active === 'Usuarios' && !isAdmin && (
            <div className="rounded-2xl border bg-white p-8 text-center">
              <p className="text-lg font-semibold text-[#1b261d]">Acceso restringido</p>
              <p className="mt-2 text-sm text-[#4a594d]">Solo el administrador puede gestionar usuarios del panel.</p>
            </div>
          )}
          {active === 'Configuración' && <SettingsView onNotice={action} />}
        </main>
      </div>
      <StockPortalDrawer drawerRef={drawerRef} active={active} isAdmin={isAdmin} onNavigate={go} onHelp={openHelp} />

      {selected.length > 0 && (
        <div className="fixed bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-sm shadow-xl">
          <b>{selected.length} seleccionados</b>
          <button onClick={exportStock} className="flex items-center gap-2 rounded-lg border px-3 py-2">
            <Download className="size-4" />
            Exportar
          </button>
          <button onClick={() => setSelected([])} aria-label="Limpiar selección">
            <X className="size-4" />
          </button>
        </div>
      )}

      <HelpCenter
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        onStartTutorial={startTutorial}
        onOpenTopic={openHelpTopic}
        initialTopicId={helpTopicId}
      />

      <GuidedTour
        active={tutorialActive}
        stepIndex={tutorialStep}
        highlightSection={tourHighlightSection}
        onNext={() => {
          if (tutorialStep >= tutorialSteps.length - 1) finishTutorial()
          else goToTutorialStep(tutorialStep + 1)
        }}
        onPrev={() => goToTutorialStep(Math.max(0, tutorialStep - 1))}
        onSkip={finishTutorial}
      />

      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl bg-[#07653c] px-4 py-3 text-sm text-white shadow-xl">
          <CheckCircle2 className="size-4" />
          {notice}
          <button onClick={() => setNotice('')} aria-label="Cerrar aviso">
            <X className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}

function Heading({ title, subtitle, action, actionLabel }: { title: string; subtitle: string; action?: () => void; actionLabel?: string }) {
  return (
    <div className="stock-section-heading">
      <div>
        <h1 className="stock-title">{title}</h1>
        <p className="mt-1 text-sm text-[#4a594d]">{subtitle}</p>
      </div>
      {action && (
        <button onClick={action} className="stock-primary inline-flex items-center gap-2">
          <Plus className="size-4" />
          {actionLabel}
        </button>
      )}
    </div>
  )
}

function Stat({ icon: Icon, label, value, change, tone }: { icon: typeof Boxes; label: string; value: string; change: string; tone: 'up' | 'down' | 'neutral' }) {
  return (
    <div className="rounded-2xl border border-[#cdd7c8] bg-white p-4">
      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#738178]">
        <Icon className="size-4 text-[#85a38b]" />
        {label}
        <Ellipsis className="ml-auto size-4 text-[#b0bab1]" />
      </div>
      <div className="mt-4 text-[25px] font-semibold">{value}</div>
      <div className={`mt-1 flex items-center gap-1 text-xs ${tone === 'up' ? 'text-[#3c9561]' : tone === 'down' ? 'text-[#d66c63]' : 'text-[#7f8e83]'}`}>
        {tone === 'up' ? <ArrowUpRight className="size-3" /> : tone === 'down' ? <ArrowDownLeft className="size-3" /> : null}
        {change}
        <span className="text-[#4a594d]">vs. mes anterior</span>
      </div>
    </div>
  )
}

function StockBreakdown({
  physical,
  reserved,
  immobilized,
  available,
  variant = 'grid',
}: {
  physical: number
  reserved: number
  immobilized: number
  available: number
  variant?: 'grid' | 'table'
}) {
  if (variant === 'table') {
    return (
      <div className="min-w-0">
        <p className="text-sm font-semibold tabular-nums text-[#07653c]">
          {available.toLocaleString('es-ES')}
          <span className="ml-1.5 text-[10px] font-medium uppercase tracking-wide text-[#4a594d]">disp.</span>
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums text-[#4a594d]">
          <span>{physical.toLocaleString('es-ES')} fís.</span>
          <span className="text-[#d6ded7]">·</span>
          <span className="text-[#be761b]">{reserved.toLocaleString('es-ES')} res.</span>
          <span className="text-[#d6ded7]">·</span>
          <span className="text-[#064b2e]">{immobilized.toLocaleString('es-ES')} inmov.</span>
        </div>
      </div>
    )
  }

  const items = [
    { label: 'Físico', value: physical, color: 'text-[#064b2e]' },
    { label: 'Reservado', value: reserved, color: 'text-[#be761b]' },
    { label: 'Inmovilizado', value: immobilized, color: 'text-[#064b2e]' },
    { label: 'Disponible', value: available, color: 'text-[#07653c] font-semibold' },
  ]
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((x) => (
        <div key={x.label} className="rounded-xl bg-[#f0f3e7] px-3 py-2">
          <p className="text-[10px] font-medium uppercase tracking-wide text-[#4a594d]">{x.label}</p>
          <p className={`text-sm tabular-nums ${x.color}`}>{x.value.toLocaleString('es-ES')}</p>
        </div>
      ))}
    </div>
  )
}

function Overview({ go, metrics, stock, onProduct, onStockFilter }: {
  go: (section: string, id?: string) => void
  metrics: AppMetrics
  stock: StockWorkspace
  onProduct: (item: Product) => void
  onStockFilter: (status: string) => void
}) {
  const { totals, reservations: { alerts } } = metrics
  const byAvailability = stock.products
    .map(product => ({ product, status: productStatus(product), available: stockTotals(product).available }))
    .sort((a, b) => a.available - b.available || a.product.name.localeCompare(b.product.name, 'es'))
  const out = byAvailability.filter(item => item.status === 'Agotado')
  const low = byAvailability.filter(item => item.status === 'Stock bajo')
  const visibleOut = out.slice(0, Math.max(2, 5 - low.length))
  const stockAlerts = [...visibleOut, ...low.slice(0, 5 - visibleOut.length)]
  const recent = stock.movements.slice(0, 5)

  return (
    <div className="stock-overview">
      <Heading title="Resumen de stock" subtitle="Consulta qué referencias y reservas requieren atención." action={() => go('Recepción')} actionLabel="Registrar entrada" />

      <dl className="stock-overview-totals" aria-label="Totales de almacén">
        {([
          ['Disponibles', totals.available],
          ['En almacén', totals.physical],
          ['Reservados', totals.reserved],
          ['Inmovilizados', totals.immobilized],
        ] as const).map(([label, amount]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{amount.toLocaleString('es-ES')}</dd>
          </div>
        ))}
      </dl>

      <nav className="stock-overview-jump" aria-label="Ir a un bloque del resumen">
        <a href="#stock-alert-heading">Bajo mínimos <span>{totals.low + totals.out}</span></a>
        <a href="#reservation-alert-heading">Reservas <span>{alerts.length}</span></a>
        <a href="#movement-overview-heading">Movimientos <span>{recent.length}</span></a>
      </nav>

      <div className="stock-overview-alerts">
        <section className="stock-overview-section" aria-labelledby="stock-alert-heading">
          <div className="stock-overview-section-head">
            <h2 id="stock-alert-heading">Bajo mínimos</h2>
            <div className="stock-overview-filters">
              <button type="button" onClick={() => onStockFilter('Agotado')}>{totals.out} agotadas</button>
              <button type="button" onClick={() => onStockFilter('Stock bajo')}>{totals.low} con stock bajo</button>
            </div>
          </div>
          {stockAlerts.length > 0 ? (
            <ul>
              {stockAlerts.map(({ product, status, available }) => (
                <li key={product.id}>
                  <button type="button" className="stock-overview-row" onClick={() => onProduct(product)}>
                    <ProductThumb productId={product.id} className="stock-overview-thumb" decorative />
                    <span className="stock-overview-row-copy">
                      <strong>{product.name}</strong>
                      <small>{[product.reference || product.internalCode, product.format].filter(Boolean).join(' · ')}</small>
                    </span>
                    <span className="stock-overview-value" data-urgent={status === 'Agotado' || undefined}>
                      <strong>{status === 'Agotado' ? 'Agotado' : `${available} disp.`}</strong>
                    </span>
                    <ChevronRight className="stock-overview-arrow" size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="stock-overview-empty">Todas las referencias tienen stock suficiente.</p>}
        </section>

        <section className="stock-overview-section" aria-labelledby="reservation-alert-heading">
          <div className="stock-overview-section-head">
            <h2 id="reservation-alert-heading">Reservas por atender</h2>
            <button type="button" className="stock-overview-link" onClick={() => go('Reservas')}>Ver reservas <ChevronRight size={14} aria-hidden /></button>
          </div>
          {alerts.length > 0 ? (
            <ul>
              {alerts.slice(0, 5).map(({ reservation, daysLeft }) => (
                <li key={reservation.id}>
                  <button type="button" className="stock-overview-row" onClick={() => go('Reservas', reservation.id)}>
                    <span className="stock-overview-symbol"><CalendarDays size={18} aria-hidden /></span>
                    <span className="stock-overview-row-copy">
                      <strong>{reservation.product}</strong>
                      <small>{reservation.client} · {reservation.quantity} {reservation.quantity === 1 ? 'formato' : 'formatos'}</small>
                    </span>
                    <span className="stock-overview-value" data-urgent={daysLeft <= 1 || undefined}>
                      <strong>{expiryStatus(daysLeft)}</strong>
                      <small>{reservation.date.replace(/^Vence /, '')}</small>
                    </span>
                    <ChevronRight className="stock-overview-arrow" size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="stock-overview-empty">No hay reservas vencidas ni con vencimiento en los próximos siete días.</p>}
        </section>
      </div>

      <section className="stock-overview-section" aria-labelledby="movement-overview-heading">
        <div className="stock-overview-section-head">
          <h2 id="movement-overview-heading">Movimientos recientes</h2>
          <button type="button" className="stock-overview-link" onClick={() => go('Movimientos')}>Ver histórico <ChevronRight size={14} aria-hidden /></button>
        </div>
        {recent.length > 0 ? (
          <ul>
            {recent.map(movement => (
              <li key={movement.id}>
                <button type="button" className="stock-overview-row stock-overview-movement" onClick={() => go('Movimientos', movement.id)}>
                  <ProductThumb productName={movement.product} className="stock-overview-thumb" decorative />
                  <span className="stock-overview-row-copy"><strong>{movement.product}</strong><small>{movement.reason}</small></span>
                  <span className="stock-overview-movement-type">{movement.type}</span>
                  <span className="stock-overview-movement-qty" data-tone={movement.tone}>
                    {movement.tone === 'neutral' ? Math.abs(movement.quantity) : movement.quantity > 0 ? `+${movement.quantity}` : movement.quantity}
                    <small> {Math.abs(movement.quantity) === 1 ? 'formato' : 'formatos'}</small>
                  </span>
                  <span className="stock-overview-movement-date">{movement.date}</span>
                  <ChevronRight className="stock-overview-arrow" size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="stock-overview-empty">Todavía no hay movimientos registrados.</p>}
      </section>
    </div>
  )
}

function Inventory({
  filtered,
  filter,
  setFilter,
  zoneFilter,
  setZoneFilter,
  query,
  setQuery,
  selected,
  select,
  grid,
  setGrid,
  family,
  setFamily,
  createProduct,
  totals,
  expanded,
  setExpanded,
  recordId,
  onClearRecord,
}: {
  filtered: Product[]
  filter: string
  setFilter: (f: string) => void
  zoneFilter: 'Todas' | LocationZone
  setZoneFilter: (z: 'Todas' | LocationZone) => void
  query: string
  setQuery: (q: string) => void
  selected: string[]
  select: (id: string) => void
  grid: boolean
  setGrid: (g: boolean) => void
  family: string
  setFamily: (f: string) => void
  createProduct: () => void
  totals: { physical: number; reserved: number; immobilized: number; available: number; references: number; low: number; out: number }
  expanded: string | null
  setExpanded: (id: string | null) => void
  recordId: string | null
  onClearRecord: () => void
}) {
  return (
    <>
      <section className="stock-inventory-hero" aria-labelledby="stock-inventory-title">
        <div>
          <h1 className="stock-title" id="stock-inventory-title">Existencias</h1>
          <p>Controla la disponibilidad por referencia, formato y lote.</p>
          <button type="button" className="stock-primary inline-flex items-center gap-2" onClick={createProduct}>
            <Plus size={16} aria-hidden /> Registrar entrada
          </button>
        </div>
        <figure><img src="/iluro/cultivo.webp" alt="" fetchPriority="high" /></figure>
      </section>

      {recordId && <button type="button" className="stock-overview-link" onClick={onClearRecord}>Ver todas las existencias</button>}
      <section className="stock-inventory-tools" aria-label="Herramientas de existencias">
        <div className="stock-inventory-tools-top">
          <div className="stock-view-switch" role="group" aria-label="Presentación de existencias">
            <button type="button" onClick={() => setGrid(false)} aria-pressed={!grid} aria-label="Vista de lista">
              <List size={16} aria-hidden /> Lista
            </button>
            <button type="button" onClick={() => setGrid(true)} aria-pressed={grid} aria-label="Vista de tarjetas">
              <Grid2X2 size={16} aria-hidden /> Tarjetas
            </button>
          </div>
          <div className="stock-kpis" aria-label="Resumen de existencias">
            <span><strong>{filtered.length}</strong>{filtered.length === totals.references ? ' referencias' : ` de ${totals.references} referencias`}</span>
            <span><strong>{totals.available.toLocaleString('es-ES')}</strong> disponibles</span>
            <button type="button" onClick={() => setFilter(filter === 'Stock bajo' ? 'Todos' : 'Stock bajo')} aria-pressed={filter === 'Stock bajo'}><strong>{totals.low}</strong> con stock bajo</button>
            <button type="button" onClick={() => setFilter(filter === 'Agotado' ? 'Todos' : 'Agotado')} aria-pressed={filter === 'Agotado'}><strong>{totals.out}</strong> agotadas</button>
          </div>
        </div>
        <div className="stock-inventory-filters" role="search" aria-label="Filtrar existencias">
          <div>
            <label htmlFor="stock-filter-query">Buscar en existencias</label>
            <span className="stock-filter-search">
              <Search size={17} aria-hidden />
              <input id="stock-filter-query" aria-label="Buscar productos" aria-description="Por nombre, referencia, código interno o lote." type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Nombre o ref." />
            </span>
          </div>
          <div>
            <label htmlFor="stock-filter-family">Familia</label>
            <select id="stock-filter-family" value={family} onChange={(e) => setFamily(e.target.value)}>
              <option value="">Todas</option>
              {iluroFamilies.map(item => <option key={item.slug}>{item.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="stock-filter-status">Estado</label>
            <select id="stock-filter-status" value={filter} onChange={(e) => setFilter(e.target.value)}>
              {['Todos', 'En stock', 'Stock bajo', 'Agotado'].map(status => <option key={status}>{status}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="stock-filter-zone">Ubicación</label>
            <select id="stock-filter-zone" value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value as 'Todas' | LocationZone)}>
              {(['Todas', 'Interior', 'Exterior', 'Cuarentena'] as const).map(zone => <option key={zone}>{zone}</option>)}
            </select>
          </div>
        </div>
        {(query || family || filter !== 'Todos' || zoneFilter !== 'Todas') && (
          <button type="button" className="stock-clear-filters" onClick={() => {
            setQuery('')
            setFamily('')
            setFilter('Todos')
            setZoneFilter('Todas')
          }}>Limpiar filtros</button>
        )}
      </section>

      {filtered.length === 0 && <p className="stock-inventory-empty">No hay referencias que coincidan con los filtros.</p>}
      {grid ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <ProductCard key={item.id} item={item} selected={selected.includes(item.id)} onSelect={() => select(item.id)} />
          ))}
        </div>
      ) : (
        <div className="stock-inventory-list">
          {filtered.length > 0 && (
            <div className="stock-inventory-row stock-inventory-labels" aria-hidden="true">
              <span />
              <span>Producto</span>
              <span>Ref. / Formato</span>
              <span>Existencias</span>
              <span>Estado</span>
              <span>Lotes</span>
            </div>
          )}
          <ul>
          {filtered.map((item) => {
            const t = stockTotals(item)
            const status = productStatus(item)
            const isOpen = expanded === item.id
            return (
              <li key={item.id} className="stock-inventory-item"
                id={recordId === item.id ? 'stock-selected-record' : undefined}
                tabIndex={recordId === item.id ? -1 : undefined}>
                <div className="stock-inventory-row">
                  <button type="button" className="stock-row-check"
                    onClick={() => select(item.id)} aria-label={`Seleccionar ${item.name}`}
                    aria-pressed={selected.includes(item.id)}>
                    <SelectCheck checked={selected.includes(item.id)} />
                  </button>
                  <div className="stock-row-product">
                    <ProductThumb productId={item.id} decorative className="stock-row-photo" />
                    <div>
                      <p>{item.name}</p>
                      <small>{item.category}</small>
                    </div>
                  </div>
                  <div className="stock-sku"><strong>{item.reference || item.internalCode}</strong><small>{item.format || item.internalCode}</small></div>
                  <div className="stock-row-quantity"><StockBreakdown {...t} variant="table" /></div>
                  <div className="stock-row-status"><Status status={status} /></div>
                  <button type="button" className="stock-secondary stock-row-lots"
                    onClick={() => setExpanded(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    aria-label={isOpen ? `Ocultar lotes de ${item.name}` : `Desplegar lotes de ${item.name}`}>
                    {item.procedencias.length} {item.procedencias.length === 1 ? 'lote' : 'lotes'}
                    <ChevronDown size={15} aria-hidden />
                  </button>
                </div>

                {isOpen && (
                  <div className="border-t border-[#e8ece8] bg-[#f0f3e7] px-4 py-4 lg:pl-[56px]">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-[#4a594d]">Procedencias y lotes</p>
                    <ProcedenciasTable procedencias={item.procedencias} location={item.location} />
                  </div>
                )}
              </li>
            )
          })}
          </ul>
        </div>
      )}
    </>
  )
}

function ProcedenciasTable({ procedencias, location }: { procedencias: Procedencia[]; location: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead>
          <tr className="text-[11px] font-semibold uppercase tracking-wide text-[#4a594d]">
            <th className="pb-2 pr-4">Proveedor</th>
            <th className="pb-2 pr-4">Lote / ubicación</th>
            <th className="pb-2 pr-4">Código barras</th>
            <th className="pb-2 pr-4">Pasaporte</th>
            <th className="pb-2 pr-4">Entrada</th>
            <th className="pb-2 pr-4">Coste</th>
            <th className="pb-2 pr-4">Margen</th>
            <th className="pb-2 pr-4">Físico</th>
            <th className="pb-2 pr-4">Reserv.</th>
            <th className="pb-2">Inmov.</th>
          </tr>
        </thead>
        <tbody>
          {procedencias.map((pr) => (
            <tr key={pr.id} className="border-t border-[#e6eedb]">
              <td className="py-2.5 pr-4 font-medium">{pr.supplier}</td>
              <td className="py-2.5 pr-4 text-[#4a594d]">{pr.lot}<small className="block">{pr.location || location}</small></td>
              <td className="py-2.5 pr-4 font-mono text-xs text-[#4a594d]">{pr.barcode || '—'}</td>
              <td className="py-2.5 pr-4 font-mono text-xs text-[#4a594d]">{pr.phytosanitaryPassport || '—'}</td>
              <td className="py-2.5 pr-4 text-[#4a594d]">{pr.entryDate}</td>
              <td className="py-2.5 pr-4">{pr.cost}</td>
              <td className="py-2.5 pr-4 text-[#4a594d]">{pr.margin}</td>
              <td className="py-2.5 pr-4">{pr.physical}</td>
              <td className="py-2.5 pr-4 text-[#be761b]">{pr.reserved}</td>
              <td className="py-2.5 text-[#064b2e]">{pr.immobilized}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ProductCard({ item, selected, onSelect }: { item: Product; selected: boolean; onSelect: () => void }) {
  const { preferences } = useAppPreferences()
  const t = stockTotals(item)
  const status = productStatus(item)
  return (
    <article className="stock-product-card">
      <div className="stock-card-media">
        {preferences.showProductPhotos ? (
          <img src={getProductImage(item.id)} alt="" loading="lazy" />
        ) : <Leaf size={32} aria-hidden />}
        <button type="button" onClick={onSelect} aria-label={`Seleccionar ${item.name}`} aria-pressed={selected}>
          <SelectCheck checked={selected} large />
        </button>
      </div>
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="stock-card-title">{item.name}</h3>
            <p className="stock-sku"><strong>{item.reference || item.internalCode}</strong><small>{item.format}</small></p>
            <p className="mt-1 text-xs text-[#4a594d]">
              {item.category} · {item.location} · {item.procedencias.length} procedencia{item.procedencias.length > 1 ? 's' : ''}
            </p>
            {item.procedencias.length > 1 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {item.procedencias.map((pr) => (
                  <span key={pr.id} className="rounded-full bg-[#f0f4f0] px-2 py-0.5 font-mono text-[10px] text-[#4a594d]">
                    {pr.phytosanitaryPassport || pr.barcode || pr.lot}
                  </span>
                ))}
              </div>
            )}
          </div>
          <Status status={status} />
        </div>
        <div className="mt-4">
          <StockBreakdown {...t} />
        </div>
      </div>
    </article>
  )
}

function SelectCheck({ checked, large, light }: { checked: boolean; large?: boolean; light?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[5px] border ${
        large ? 'size-6' : 'size-[18px]'
      } ${
        checked
          ? 'border-[#07653c] bg-[#07653c] text-white shadow-sm'
          : light
            ? 'border-white/90 bg-white/95 text-transparent shadow-sm'
            : 'border-[#c5d0c7] bg-white text-transparent'
      }`}
    >
      {checked && <Check className={large ? 'size-3.5' : 'size-3'} strokeWidth={3} />}
    </span>
  )
}

function productImageForName(name: string) {
  const match = products.find((p) => p.name === name)
  return match ? getProductImage(match.id) : '/iluro/favicon.png'
}

function ProductThumb({ productId, productName, className = '', decorative = false }: { productId?: string; productName?: string; className?: string; decorative?: boolean }) {
  const { preferences } = useAppPreferences()
  const src = productId ? getProductImage(productId) : productImageForName(productName ?? '')
  const label = productName ?? products.find((p) => p.id === productId)?.name ?? 'Producto'
  if (!preferences.showProductPhotos) {
    return (
      <div className={`flex shrink-0 items-center justify-center bg-[var(--ep-accent-soft)] text-[var(--ep-primary)] ${className}`}>
        <Leaf className="size-[45%]" />
      </div>
    )
  }
  return <img src={src} alt={decorative ? '' : label} loading="lazy" className={`shrink-0 bg-[var(--ep-accent-soft)] object-cover ${className}`} />
}

function Status({ status }: { status: string }) {
  const { preferences } = useAppPreferences()
  const styles: Record<string, { text: string; dot: string; bg: string }> = {
    'En stock': { text: 'text-[#064b2e]', dot: 'bg-[#3c9561]', bg: 'bg-[var(--ep-accent-soft)]' },
    'Stock bajo': { text: 'text-[#8a5a12]', dot: 'bg-[#d59036]', bg: 'bg-[#fef3c7]' },
    Agotado: { text: 'text-[#9e4a44]', dot: 'bg-[#c55f58]', bg: 'bg-[#fde3e0]' },
  }
  const style = styles[status] ?? { text: 'text-[#4a594d]', dot: 'bg-[#4a594d]', bg: 'bg-[#f0f4f0]' }
  const chipRadius = preferences.chipStyle === 'pill' ? '9999px' : preferences.chipStyle === 'rounded' ? '0.5rem' : '0.25rem'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-0.5 text-xs font-medium ${style.text} ${style.bg}`}
      style={{ borderRadius: chipRadius }}
    >
      <span className={`size-1.5 shrink-0 rounded-full ${style.dot}`} />
      {status}
    </span>
  )
}

function Movements({ action, movements, metrics, openForm, recordId, onClearRecord }: {
  action: (m: string) => void; movements: Movement[]; metrics: AppMetrics; openForm: () => void;
  recordId: string | null; onClearRecord: () => void
}) {
  const [typeFilter, setTypeFilter] = useState('Todos')
  const types = ['Todos', 'Entrada', 'Salida', 'Reserva', 'Liberación', 'Merma', 'Rotura', 'Ajuste', 'Inmovilizado']
  const { month, reservations: resMetrics } = metrics
  const filtered = movements.filter(m => recordId
    ? m.id === recordId
    : typeFilter === 'Todos' || m.type === typeFilter)

  return (
    <>
      <Heading title="Movimientos" subtitle="Cada cambio queda registrado con producto, cantidad, usuario, tipo y motivo" action={openForm} actionLabel="Registrar movimiento" />
      {recordId ? (
        <button type="button" className="stock-overview-link mb-3" onClick={onClearRecord}>Ver todos los movimientos</button>
      ) : <>
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat icon={ArrowDownLeft} label="ENTRADAS ESTE MES" value={String(month.entries)} change={`+${month.entriesDeltaPct}%`} tone="up" />
          <Stat icon={ArrowUpRight} label="SALIDAS Y MERMAS" value={String(month.exitsAndMermas)} change={`+${month.exitsDeltaPct}%`} tone="neutral" />
          <Stat icon={Bookmark} label="RESERVAS ACTIVAS" value={String(resMetrics.active)} change={resMetrics.activeDelta.change} tone={resMetrics.activeDelta.tone} />
          <Stat icon={CircleAlert} label="MERMAS SIN ANOTAR" value={String(month.mermasPending)} change="+1" tone="down" />
        </div>

        <div className="mb-4 flex flex-wrap gap-1 rounded-xl bg-[#f0f4f0] p-1 text-xs font-medium text-[#7f8e83]">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-2 transition-colors ${typeFilter === t ? 'bg-white text-[#064b2e] shadow-sm' : 'hover:bg-white/70'}`}
            >
              {t}
            </button>
          ))}
        </div>

      </>}
      <div className="overflow-hidden rounded-2xl border bg-white">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="font-semibold">
            {recordId ? 'Movimiento seleccionado' : 'Histórico reciente'}
            {typeFilter !== 'Todos' && <span className="ml-2 text-sm font-normal text-[#4a594d]">· {typeFilter}</span>}
          </h2>
          <button onClick={() => action('Histórico exportado a Excel')} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
            <Download className="size-3" />
            Exportar CSV / Excel
          </button>
        </div>
        {filtered.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-[#4a594d]">No hay movimientos de tipo «{typeFilter}» en el histórico reciente.</p>
        ) : (
          filtered.map((m) => (
            <div key={m.id} id={recordId === m.id ? 'stock-selected-record' : undefined}
              tabIndex={recordId === m.id ? -1 : undefined} className="grid gap-2 border-b px-5 py-4 last:border-0 lg:grid-cols-[1.2fr_0.9fr_0.7fr_1.5fr_0.8fr_0.9fr] lg:items-center">
              <div className="flex items-center gap-3">
                <ProductThumb productName={m.product} className="size-9 rounded-lg" />
                <b className="text-sm">{m.product}</b>
              </div>
              <span className="text-sm text-[#4a594d]">{m.type}</span>
              <span className={`font-semibold ${m.quantity > 0 ? 'text-[#3c9561]' : m.quantity < 0 ? 'text-[#c55f58]' : 'text-[#064b2e]'}`}>
                {m.quantity > 0 ? '+' : ''}
                {m.quantity} uds.
              </span>
              <span className="text-sm text-[#4a594d]">{m.reason}</span>
              <span className="text-xs text-[#4a594d]">{m.user}</span>
              <span className="text-xs text-[#4a594d]">{m.date}</span>
            </div>
          ))
        )}
      </div>
    </>
  )
}

function ReservationsView({ action, reservations: list, metrics, products, onReserve, recordId, onClearRecord }: {
  action: (m: string) => void; reservations: Reservation[]; metrics: AppMetrics; products: Product[];
  onReserve: (r: Reservation) => boolean; recordId: string | null; onClearRecord: () => void
}) {
  const [wizardOpen, setWizardOpen] = useState(false)
  const statusStyle: Record<string, string> = {
    Activa: 'bg-[#e3f5e8] text-[#328354]',
    Vencida: 'bg-[#fde3e0] text-[#c55f58]',
    Retirada: 'bg-[#e6eedb] text-[#4a594d]',
  }
  const { active, expiring, withdrawnMonth, activeDelta, expiringDelta, withdrawnDelta, alerts } = metrics.reservations
  const visible = recordId ? list.filter(reservation => reservation.id === recordId) : list
  return (
    <>
      <Heading title="Reservas" subtitle="Unidades reservadas reducen la disponibilidad sin retirar el stock físico" action={() => setWizardOpen(true)} actionLabel="Nueva reserva" />
      {recordId ? (
        <button type="button" className="stock-overview-link mb-3" onClick={onClearRecord}>Ver todas las reservas</button>
      ) : <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat icon={Bookmark} label="RESERVAS ACTIVAS" value={String(active)} change={activeDelta.change} tone={activeDelta.tone} />
        <Stat icon={CircleAlert} label="POR ATENDER" value={String(expiring)} change={expiringDelta.change} tone={expiringDelta.tone} />
        <Stat icon={CheckCircle2} label="RETIRADAS ESTE MES" value={String(withdrawnMonth)} change={withdrawnDelta.change} tone={withdrawnDelta.tone} />
      </div>}
      <div className="overflow-hidden rounded-2xl border bg-white">
        {visible.map((r) => {
          const overdue = alerts.some(alert => alert.reservation.id === r.id && alert.daysLeft < 0)
          const status = overdue ? 'Vencida' : r.status
          return (
            <div key={r.id} id={recordId === r.id ? 'stock-selected-record' : undefined}
              tabIndex={recordId === r.id ? -1 : undefined} className="flex flex-col gap-3 border-b px-5 py-5 last:border-0 sm:flex-row sm:items-center">
              <ProductThumb productName={r.product} className="size-11 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{r.product}</p>
                <p className="text-sm text-[#4a594d]">
                  {r.quantity} uds. · {r.client}
                </p>
                <p className="mt-1 text-xs text-[#4a594d]">{r.notes}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-[#4a594d]">{r.date}</span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyle[status]}`}>{status}</span>
                <button onClick={() => action(`Opciones de reserva ${r.id}`)} aria-label="Más opciones">
                  <MoreHorizontal className="size-5 text-[#6d826f]" />
                </button>
              </div>
            </div>
          )
        })}
      </div>
      
      <ReservationWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        products={products}
        onCreate={onReserve}
      />
    </>
  )
}

function Reception({ onEntry, onDocument, products, createOnly }: { onEntry: (entry: StockEntry) => boolean; onDocument: (document: ParsedAlbaran) => boolean; products: Product[]; createOnly: boolean }) {
  const [manualQuery, setManualQuery] = useState('')
  const [manualNonce, setManualNonce] = useState(0)

  const openManual = (productName = '') => {
    if (productName) setManualQuery(productName)
    setManualNonce((n) => n + 1)
    document.getElementById('manual-entry-wizard')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <Heading
        title="Recepción"
        subtitle="Registra formatos por referencia y lote, con albarán o a mano."
        action={() => openManual()}
        actionLabel="Entrada a mano"
      />
      {!createOnly && <ReceptionWizard onComplete={onDocument} onCreateFicha={openManual} />}
      <div className="my-8 flex items-center gap-4" role="separator">
        <span className="h-px flex-1 bg-[#d7ddd8]" />
        <h2 className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4a594d]">O, si no hay documento</h2>
        <span className="h-px flex-1 bg-[#d7ddd8]" />
      </div>
      <div id="manual-entry-wizard" className="stock-scroll-target">
        <ManualEntryWizard key={`${manualQuery}-${manualNonce}`} products={products} onComplete={onEntry} initialQuery={manualQuery} />
      </div>
    </>
  )
}

function Locations({ action, locations }: { action: (m: string) => void; locations: AppMetrics['locations'] }) {
  return (
    <>
      <Heading title="Ubicaciones" subtitle="Consulta dónde está cada producto, incluida la cuarentena fitosanitaria" action={() => action('Nueva ubicación preparada')} actionLabel="Añadir ubicación" />
      <div className="grid gap-4 md:grid-cols-2">
        {locations.map((l) => (
          <div key={l.name} className="overflow-hidden rounded-2xl border bg-white">
            <div className="relative h-28">
              <img src={getLocationImage(l.name)} alt={l.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
              <div className={`absolute bottom-3 left-3 flex size-10 items-center justify-center rounded-xl shadow-sm ${l.name.includes('Cuarentena') ? 'bg-[#e8f1e4] text-[#064b2e]' : 'bg-white/95 text-[#07653c]'}`}>
                {l.name.includes('Cuarentena') ? <Lock className="size-5" /> : <MapPin className="size-5" />}
              </div>
              <button onClick={() => action(`Editando ${l.name}`)} className="absolute right-3 top-3 rounded-lg bg-white/90 p-1.5 backdrop-blur-sm">
                <Ellipsis className="size-5 text-[#4a594d]" />
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">{l.name}</h3>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  l.zone === 'Cuarentena' ? 'bg-[#e8f1e4] text-[#064b2e]' : l.zone === 'Exterior' ? 'bg-[#e8f1e4] text-[#07653c]' : 'bg-[#f0f4f0] text-[#4a594d]'
                }`}>
                  {l.zone}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#4a594d]">{l.description}</p>
              <p className="mt-4 text-xl font-semibold">
                {l.items} referencias · {l.units.toLocaleString('es-ES')} uds.
              </p>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function MovementBarChart({ chart }: { chart: AppMetrics['month']['movementChart'] }) {
  const max = Math.max(...chart.map((b) => b.value), 1)
  const chartHeight = 176

  return (
    <div className="mt-8">
      <div className="mb-4 flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#4a594d]">
        <span className="flex items-center gap-1.5">
          <i className="inline-block size-2.5 rounded-sm bg-[#5a9a6a]" />
          Entradas
        </span>
        <span className="flex items-center gap-1.5">
          <i className="inline-block size-2.5 rounded-sm bg-[#eacb8d]" />
          Salidas y mermas
        </span>
      </div>

      <div className="relative rounded-xl bg-[#fafbfa] px-3 pb-2 pt-6 sm:px-5">
        <div className="pointer-events-none absolute inset-x-3 top-6 bottom-10 flex flex-col justify-between sm:inset-x-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="border-t border-dashed border-[#e8ece8]" />
          ))}
        </div>

        <div className="relative flex items-end justify-between gap-2 sm:gap-4" style={{ height: chartHeight }}>
          {chart.map((bar) => {
            const totalH = Math.max(Math.round((bar.value / max) * (chartHeight - 28)), 16)
            const entriesH = Math.round((bar.entries / bar.value) * totalH)
            const exitsH = totalH - entriesH

            return (
              <div key={bar.label} className="flex flex-1 flex-col items-center justify-end" style={{ height: chartHeight }}>
                <span className="mb-2 text-[11px] font-semibold tabular-nums text-[#4a594d]">{bar.value}</span>
                <div className="flex w-full max-w-14 flex-col justify-end overflow-hidden rounded-t-xl shadow-sm" style={{ height: totalH }}>
                  <div className="bg-gradient-to-t from-[#4a8560] to-[#7fb892]" style={{ height: entriesH }} title={`${bar.entries} entradas`} />
                  <div className="bg-gradient-to-t from-[#d4a84a] to-[#edd9a0]" style={{ height: exitsH }} title={`${bar.exits} salidas`} />
                </div>
                <span className="mt-3 text-xs font-medium capitalize text-[#4a594d]">{bar.label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function userInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

const LOG_PAGE_SIZE = 8

function ActivityLogPanel({ entries, onExport }: { entries: ActivityLogEntry[]; onExport: () => void }) {
  const [userFilter, setUserFilter] = useState('Todos')
  const [moduleFilter, setModuleFilter] = useState('Todos')
  const [dateFilter, setDateFilter] = useState('Todos')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const users = useMemo(() => ['Todos', ...new Set(entries.map((e) => e.user))], [entries])
  const modules = useMemo(() => ['Todos', ...new Set(entries.map((e) => e.module))], [entries])
  const dates = useMemo(() => {
    const unique = [...new Set(entries.map((e) => e.date))]
    const order = ['Hoy', 'Ayer', '6 mar', '5 mar', '4 mar']
    return ['Todos', ...order.filter((d) => unique.includes(d)), ...unique.filter((d) => !order.includes(d))]
  }, [entries])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (userFilter !== 'Todos' && entry.user !== userFilter) return false
      if (moduleFilter !== 'Todos' && entry.module !== moduleFilter) return false
      if (dateFilter !== 'Todos' && entry.date !== dateFilter) return false
      if (!q) return true
      const haystack = `${entry.user} ${entry.role} ${entry.action} ${entry.detail} ${entry.module}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [entries, userFilter, moduleFilter, dateFilter, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / LOG_PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * LOG_PAGE_SIZE, currentPage * LOG_PAGE_SIZE)

  const setUser = (value: string) => {
    setUserFilter(value)
    setPage(1)
  }
  const setModule = (value: string) => {
    setModuleFilter(value)
    setPage(1)
  }
  const setDate = (value: string) => {
    setDateFilter(value)
    setPage(1)
  }

  return (
    <div className="mt-5 rounded-2xl border bg-white p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-semibold">Log de acciones</h2>
          <p className="mt-1 text-sm text-[#4a594d]">Trazabilidad de operaciones · filtra y consulta por usuario</p>
        </div>
        <button
          onClick={onExport}
          className="flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium text-[#4a594d] transition-colors hover:bg-[#f0f3e7]"
        >
          <Download className="size-3.5" />
          Exportar log
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 sm:max-w-[280px]">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6d826f]" />
          <input
            aria-label="Buscar en log de acciones"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Buscar acción, usuario o detalle…"
            className="h-10 w-full rounded-xl border border-[#cdd7c8] bg-white pl-10 text-sm outline-none focus:border-[#8bb795]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filtrar por usuario"
            value={userFilter}
            onChange={(e) => setUser(e.target.value)}
            className="h-10 rounded-xl border border-[#cdd7c8] bg-white px-3 text-sm text-[#4a594d] outline-none focus:border-[#8bb795]"
          >
            {users.map((u) => (
              <option key={u} value={u}>
                {u === 'Todos' ? 'Todos los usuarios' : u}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por módulo"
            value={moduleFilter}
            onChange={(e) => setModule(e.target.value)}
            className="h-10 rounded-xl border border-[#cdd7c8] bg-white px-3 text-sm text-[#4a594d] outline-none focus:border-[#8bb795]"
          >
            {modules.map((m) => (
              <option key={m} value={m}>
                {m === 'Todos' ? 'Todos los módulos' : m}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por fecha"
            value={dateFilter}
            onChange={(e) => setDate(e.target.value)}
            className="h-10 rounded-xl border border-[#cdd7c8] bg-white px-3 text-sm text-[#4a594d] outline-none focus:border-[#8bb795]"
          >
            {dates.map((d) => (
              <option key={d} value={d}>
                {d === 'Todos' ? 'Todas las fechas' : d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-3 text-xs text-[#4a594d]">
        {filtered.length} registro{filtered.length !== 1 ? 's' : ''}
        {(userFilter !== 'Todos' || moduleFilter !== 'Todos' || dateFilter !== 'Todos' || query) && ' · filtros activos'}
      </p>

      <div className="mt-3 overflow-x-auto rounded-xl border border-[#e6eedb]">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#e6eedb] bg-[#f4f7f0] text-[11px] font-semibold uppercase tracking-wide text-[#4a594d]">
              <th className="px-4 py-3">Fecha / hora</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Módulo</th>
              <th className="px-4 py-3">Acción</th>
              <th className="px-4 py-3">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#4a594d]">
                  No hay registros con estos filtros.
                </td>
              </tr>
            ) : (
              pageItems.map((entry) => (
                <tr key={entry.id} className="border-b border-[#e6eedb] last:border-0 hover:bg-[#fafcfa]">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4a594d]">
                    {entry.date} · {entry.time}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#bed5c2] text-[10px] font-semibold text-[#064b2e]">
                        {userInitials(entry.user)}
                      </span>
                      <span className="font-medium text-[#1b261d]">{entry.user}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#4a594d]">{entry.role}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[#e8f3ea] px-2 py-0.5 text-[11px] font-medium text-[#07653c]">{entry.module}</span>
                  </td>
                  <td className="px-4 py-3 text-[#4a594d]">{entry.action}</td>
                  <td className="max-w-[280px] truncate px-4 py-3 text-xs text-[#4a594d]" title={entry.detail}>
                    {entry.detail}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#4a594d]">
          {pageItems.length === 0
            ? 'Ningún registro en esta página'
            : `Mostrando ${(currentPage - 1) * LOG_PAGE_SIZE + 1}–${(currentPage - 1) * LOG_PAGE_SIZE + pageItems.length} de ${filtered.length}`}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium text-[#4a594d] transition-colors hover:bg-[#f0f3e7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-3.5" />
            Anterior
          </button>
          <span className="px-2 text-xs text-[#4a594d]">
            Página {currentPage} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium text-[#4a594d] transition-colors hover:bg-[#f0f3e7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}

function Reports({ action, metrics }: { action: (m: string) => void; metrics: AppMetrics }) {
  const { totals, month } = metrics
  return (
    <>
      <Heading title="Informes" subtitle="Exporta el histórico y consulta la evolución de existencias" action={() => action('Informe descargado')} actionLabel="Exportar informe" />
      <div className="grid gap-4 md:grid-cols-3">
        <ReportCard title="Unidades físicas" value={totals.physical.toLocaleString('es-ES')} detail="Total en almacén e invernaderos" icon={Boxes} />
        <ReportCard title="Disponibles para venta" value={totals.available.toLocaleString('es-ES')} detail="Tras reservas e inmovilizado" icon={Leaf} />
        <ReportCard title="Mermas este mes" value={String(month.mermasRecorded)} detail="Roturas, deterioro y pérdidas" icon={CircleAlert} />
      </div>
      <div className="mt-5 rounded-2xl border bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Evolución de movimientos</h2>
            <p className="mt-1 text-sm text-[#4a594d]">Entradas, salidas y mermas · últimos seis meses</p>
          </div>
          <CalendarDays className="size-5 text-[#87a28b]" />
        </div>
        <MovementBarChart chart={month.movementChart} />
      </div>
      <ActivityLogPanel entries={activityLog} onExport={() => action('Log de acciones exportado')} />
    </>
  )
}

function ReportCard({ title, value, detail, icon: Icon }: { title: string; value: string; detail: string; icon: typeof Boxes }) {
  return (
    <div className="rounded-2xl border bg-white p-5">
      <div className="flex size-10 items-center justify-center rounded-xl bg-[#e8f1e4] text-[#07653c]">
        <Icon className="size-5" />
      </div>
      <p className="mt-5 text-sm text-[#4a594d]">{title}</p>
      <b className="mt-1 block text-2xl">{value}</b>
      <p className="mt-1 text-xs text-[#4a594d]">{detail}</p>
    </div>
  )
}

