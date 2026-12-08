'use client'

import { useEffect, useState, type RefObject } from 'react'
import {
  Bookmark, CircleHelp, FileText, LayoutDashboard, MapPin, Package,
  PanelLeftClose, PanelLeftOpen, ScanLine, Settings, TrendingUp, Users, X,
} from 'lucide-react'
import { PublicWebsiteLink } from '@/components/stock-portal-header'

const sections = [
  ['Resumen', LayoutDashboard],
  ['Existencias', Package],
  ['Movimientos', TrendingUp],
  ['Reservas', Bookmark, 'Pedidos B2B'],
  ['Recepción', ScanLine, 'Entradas de stock'],
  ['Ubicaciones', MapPin, 'Zonas de almacén'],
  ['Informes', FileText],
] as const

type StockNavigationProps = {
  active: string
  isAdmin: boolean
  onNavigate: (section: string) => void
  onHelp: () => void
}

function StockNavigation({ active, isAdmin, onNavigate, onHelp, collapsed = false }: StockNavigationProps & { collapsed?: boolean }) {
  function sectionButton(label: string, Icon: typeof LayoutDashboard, display = label) {
    return (
      <button key={label} type="button" aria-label={display} title={collapsed ? display : undefined}
        aria-current={active === label ? 'page' : undefined} data-tour-nav={label} onClick={() => onNavigate(label)}>
        <Icon size={18} aria-hidden /> <span>{display}</span>
      </button>
    )
  }

  return (
    <nav className="stock-sidebar-nav" aria-label="Secciones de stock">
      <div className="stock-sidebar-links">
        {sections.map(([label, Icon, display]) => sectionButton(label, Icon, display))}
      </div>
      <div className="stock-sidebar-links stock-sidebar-secondary">
        {isAdmin && sectionButton('Usuarios', Users)}
        <button type="button" aria-label="Ayuda" title={collapsed ? 'Ayuda' : undefined} onClick={onHelp}>
          <CircleHelp size={18} aria-hidden /> <span>Ayuda</span>
        </button>
        {sectionButton('Configuración', Settings)}
      </div>
    </nav>
  )
}

export function StockPortalSidebar(props: StockNavigationProps) {
  const [collapsed, setCollapsed] = useState(false)
  const toggleLabel = collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'

  return (
    <aside className="stock-sidebar" data-collapsed={collapsed || undefined}>
      <div className="stock-sidebar-heading">
        <span>Gestión de stock</span>
        <button type="button" aria-label={toggleLabel} aria-expanded={!collapsed} title={toggleLabel} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <PanelLeftOpen size={17} aria-hidden /> : <PanelLeftClose size={17} aria-hidden />}
        </button>
      </div>
      <StockNavigation {...props} collapsed={collapsed} />
    </aside>
  )
}

export function StockPortalDrawer({ drawerRef, ...props }: StockNavigationProps & { drawerRef: RefObject<HTMLDialogElement | null> }) {
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)')
    const sync = () => {
      if (desktop.matches) drawerRef.current?.close()
    }
    desktop.addEventListener('change', sync)
    return () => desktop.removeEventListener('change', sync)
  }, [drawerRef])

  function close() {
    drawerRef.current?.close()
  }

  return (
    <dialog ref={drawerRef} id="stock-menu-lateral" className="stock-drawer" aria-labelledby="stock-drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}>
      <div className="stock-drawer-body">
        <div className="stock-sidebar-heading">
          <h2 id="stock-drawer-title">Gestión de stock</h2>
          <button type="button" aria-label="Cerrar menú lateral" onClick={close}>
            <X size={20} aria-hidden />
          </button>
        </div>
        <StockNavigation {...props} onNavigate={(section) => { close(); props.onNavigate(section) }}
          onHelp={() => { close(); props.onHelp() }} />
        <PublicWebsiteLink className="stock-drawer-website" />
      </div>
    </dialog>
  )
}
