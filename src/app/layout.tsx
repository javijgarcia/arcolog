import type { Metadata } from 'next'
import { Bricolage_Grotesque } from 'next/font/google'
import './globals.css'
import { TimezoneSync } from '@/components/TimezoneSync'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'ArcoLog — Diario de entrenamiento para arqueros', template: '%s — ArcoLog' },
  description: 'La app de tiro con arco para registrar sesiones, analizar tu progreso y gestionar grupos de entrenamiento. Gratis para arqueros y entrenadores.',
  keywords: ['tiro con arco', 'arqueria', 'diario entrenamiento arqueros', 'app arqueria', 'entrenamiento arco', 'recurvo', 'compuesto', 'longbow', 'registro flechas', 'arcolog'],
  authors: [{ name: 'ArcoLog' }],
  creator: 'ArcoLog',
  metadataBase: new URL('https://arcolog.vercel.app'),
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://arcolog.vercel.app',
    siteName: 'ArcoLog',
    title: 'ArcoLog — Diario de entrenamiento para arqueros',
    description: 'La app de tiro con arco para registrar sesiones, analizar tu progreso y gestionar grupos de entrenamiento. Gratis para arqueros y entrenadores.',
    images: [{ url: '/logo.png', width: 512, height: 512, alt: 'ArcoLog' }],
  },
  twitter: {
    card: 'summary',
    title: 'ArcoLog — Diario de entrenamiento para arqueros',
    description: 'La app de tiro con arco para registrar sesiones, analizar tu progreso y gestionar grupos de entrenamiento.',
    images: ['/logo.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  verification: {
    google: 'WGmahsi3ppP5zAUL-I8vGSqi8xM-iQZAH_lkAWuY-2U',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${bricolage.variable} font-sans antialiased`}>
        <TimezoneSync />
        {children}
      </body>
    </html>
  )
}
