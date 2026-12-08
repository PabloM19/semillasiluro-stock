'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, CircleHelp, Menu, Search } from 'lucide-react'
import { NotificationsPanel } from '@/components/notifications-panel'
import { UserMenu } from '@/components/user-menu'

export function PublicWebsiteLink({ className }: { className: string }) {
  return (
    <a className={className} href="https://semillasiluro.com/">
      <ArrowLeft size={17} aria-hidden /> Volver a la web
    </a>
  )
}

export function StockPortalMasthead({ children, menuToggle }: { children?: ReactNode; menuToggle?: ReactNode }) {
  return (
    <div className="stock-masthead">
      <div className="stock-wrap stock-masthead-inner">
        <div className={menuToggle ? 'stock-identity stock-identity-with-menu' : 'stock-identity'}>
          {menuToggle}
          <img src="/iluro/logo.png" alt="Semillas Iluro" width="118" height="50" />
          <span>Stock interno</span>
        </div>
        <div className={children ? 'stock-masthead-actions stock-masthead-signed-in' : 'stock-masthead-actions'}>
          <PublicWebsiteLink className="stock-public-link" />
          {children}
        </div>
      </div>
    </div>
  )
}

type StockPortalHeaderProps = {
  active: string
  onOpenMenu: () => void
  onNavigate: (section: string) => void
  onHelp: () => void
  onNotice: (message: string) => void
  searchValue: string
  onSearch: (value: string) => void
  searchResults: (closeSearch: () => void) => ReactNode
}

export function StockPortalHeader({
  active, onOpenMenu, onNavigate, onHelp, onNotice, searchValue, onSearch, searchResults,
}: StockPortalHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const searchGroup = useRef<HTMLDivElement>(null)
  const searchTrigger = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function closeSearch() {
    setSearchOpen(false)
    searchTrigger.current?.focus()
  }

  useEffect(() => {
    if (!searchOpen) return
    inputRef.current?.focus()
    function closeOutside(event: PointerEvent) {
      if (!searchGroup.current?.contains(event.target as Node)) setSearchOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeSearch()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [searchOpen])

  return (
    <header className="stock-topbar">
      <a href="#contenido-stock" className="stock-skip">Saltar al contenido</a>
      <StockPortalMasthead menuToggle={
        <button type="button" className="stock-header-icon stock-menu-toggle" aria-label="Abrir menú lateral"
          aria-haspopup="dialog" aria-controls="stock-menu-lateral" data-tour-nav={active} onClick={onOpenMenu}>
          <Menu size={21} aria-hidden />
        </button>
      }>
        <div className="stock-search-group" ref={searchGroup}>
          <button
            ref={searchTrigger}
            type="button"
            className="stock-header-icon"
            aria-label="Abrir búsqueda de productos"
            title="Buscar productos"
            aria-expanded={searchOpen}
            aria-controls="stock-quick-search"
            onClick={() => setSearchOpen(!searchOpen)}
          >
            <Search size={19} aria-hidden />
          </button>
          <div className="stock-header-popover stock-search-popover" id="stock-quick-search" hidden={!searchOpen}>
            <label htmlFor="stock-quick-input">Consulta rápida de productos</label>
            <input id="stock-quick-input" ref={inputRef} type="search" value={searchValue}
              onChange={(event) => onSearch(event.target.value)} placeholder="Nombre, referencia o código…" />
            {searchValue.trim().length >= 2 && searchResults(closeSearch)}
          </div>
        </div>
        <button type="button" className="stock-header-icon stock-help-shortcut" onClick={onHelp} aria-label="Centro de ayuda" title="Centro de ayuda">
          <CircleHelp size={19} aria-hidden />
        </button>
        <NotificationsPanel onOpen={onNavigate} />
        <UserMenu onOpenSettings={() => onNavigate('Configuración')} onNotice={onNotice} />
      </StockPortalMasthead>
    </header>
  )
}
