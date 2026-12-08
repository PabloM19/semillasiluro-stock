import type { Metadata, Viewport } from 'next'
import './globals.css'
import './iluro-stock.css'

export const metadata: Metadata = {
  title: 'Stock interno · Semillas Iluro',
  robots: { index: false, follow: false },
  description: 'Control de existencias, pedidos profesionales y expedición para el almacén de Semillas Iluro.',
  generator: 'Zerion',
  icons: {
    icon: '/iluro/favicon.png',
    apple: '/iluro/favicon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfcf8' },
    { media: '(prefers-color-scheme: dark)', color: '#093d28' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
