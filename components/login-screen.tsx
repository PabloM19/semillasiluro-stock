'use client'

import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useAppPreferences } from '@/components/app-preferences-provider'
import { StockPortalMasthead } from '@/components/stock-portal-header'

export function LoginScreen() {
  const { login } = useAppPreferences()
  const [visible, setVisible] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    login()
  }

  return (
    <div className="stock-portal stock-login">
      <header><StockPortalMasthead /></header>
      <main className="stock-wrap stock-login-grid">
        <figure><img src="/iluro/cultivo.webp" alt="Hileras de plantas en cultivo" /></figure>
        <section className="stock-login-panel" aria-labelledby="stock-login-title">
          <h1 id="stock-login-title">Acceso a stock</h1>
          <p>Demostración con referencias de Semillas Iluro. Entra con un correo válido y una contraseña inventada.</p>
          <form onSubmit={submit}>
            <label htmlFor="stock-email">Correo electrónico</label>
            <input id="stock-email" type="email" autoComplete="username" required maxLength={200} />
            <label htmlFor="stock-password">Contraseña de prueba</label>
            <div className="stock-password">
              <input id="stock-password" type={visible ? 'text' : 'password'} autoComplete="off" required maxLength={200} />
              <button type="button" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            <button type="submit" className="stock-primary">Iniciar sesión</button>
          </form>
        </section>
      </main>
    </div>
  )
}
