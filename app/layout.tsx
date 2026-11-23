import type { Metadata, Viewport } from 'next'
import { Source_Code_Pro, Bebas_Neue } from 'next/font/google'
import './globals.css'
import { CartProvider } from '@/context/CartContext'
import { Analytics } from '@vercel/analytics/react'
import Script from 'next/script'
import CookieBanner from '@/components/CookieBanner'

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-code',
  display: 'swap',
})

const bebasNeue = Bebas_Neue({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-bebas',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'STENCIL2 | Gafas de Sol — Diseñado para los días de sol',
  description:
    'Descubre la colección de gafas de sol STENCIL2. Diseño urbano, calidad premium. Desde 29€. Envío gratuito a partir de 50€. España.',
  keywords: [
    'gafas de sol',
    'gafas sol hombre',
    'gafas sol mujer',
    'gafas sol baratas España',
    'gafas sol 29 euros',
    'gafas sol streetwear',
    'STENCIL2',
  ],
  openGraph: {
    title: 'STENCIL2 | Gafas de Sol',
    description: 'Diseño urbano, calidad premium. Desde 29€.',
    siteName: 'STENCIL2',
    locale: 'es_ES',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" className={`${bebasNeue.variable} ${sourceCodePro.variable}`}>
      <body className="bg-black text-white antialiased font-code">
        <Script id="registrar-visita" strategy="afterInteractive">
          {`
            (async function registrarVisita() {
              const supabaseUrl = 'https://qxgfijtibracrrlhceeo.supabase.co';
              const supabaseAnonKey = 'sb_publishable_SAujRd5vtbNvHU4pxJj5Kw_iEvTbs8w';
              const projectId = '29ecfe7e-1e59-43ea-a52d-7b00e7bcabcc';

              // Solo el dominio oficial, una vez por sesión y sin bots
              if (!/(^|\\.)stencil2\\.com$/.test(location.hostname)) return;
              if (navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse|headless/i.test(navigator.userAgent)) return;
              try {
                if (sessionStorage.getItem('jgs_visit')) return;
                sessionStorage.setItem('jgs_visit', '1');
              } catch (e) {}

              try {
                const resGet = await fetch(supabaseUrl + '/rest/v1/proyectos?id=eq.' + projectId + '&select=visitas', {
                  headers: { 'apikey': supabaseAnonKey, 'Authorization': 'Bearer ' + supabaseAnonKey }
                });
                const data = await resGet.json();
                let visitasActuales = parseInt(data[0].visitas || "0");

                await fetch(supabaseUrl + '/rest/v1/proyectos?id=eq.' + projectId, {
                  method: 'PATCH',
                  headers: { 
                    'apikey': supabaseAnonKey, 
                    'Authorization': 'Bearer ' + supabaseAnonKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=minimal'
                  },
                  body: JSON.stringify({ visitas: (visitasActuales + 1).toString() })
                });
              } catch(e) {}
            })();
          `}
        </Script>
        <CartProvider>
          {children}
          <CookieBanner />
        </CartProvider>
        <Analytics />
      </body>
    </html>
  )
}
