'use client'

import { useState, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  LayoutDashboard,
  Package,
  Mail,
  Users,
  Glasses,
  Tag,
  MessageSquare,
  LogOut,
  ExternalLink,
  RefreshCw,
  BookOpen,
  type LucideIcon,
} from 'lucide-react'
import AdminLoginView from './AdminLoginView'
import AdminOverviewTab from './AdminOverviewTab'
import AdminOrdersTab, { type QuickComposePayload } from './AdminOrdersTab'
import AdminEmailsTab from './AdminEmailsTab'
import AdminStoreTab from './AdminStoreTab'

type TabId = 'overview' | 'orders' | 'emails' | 'customers' | 'catalog' | 'promos' | 'support'

const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Resumen & Reportes', icon: LayoutDashboard },
  { id: 'orders', label: 'Pedidos & Envíos', icon: Package },
  { id: 'emails', label: 'Correos STENCIL2', icon: Mail },
  { id: 'customers', label: 'Clientes & Club', icon: Users },
  { id: 'catalog', label: 'Catálogo & Stock', icon: Glasses },
  { id: 'promos', label: 'Cupones', icon: Tag },
  { id: 'support', label: 'Soporte & B2B', icon: MessageSquare },
]

interface AdminDashboardClientProps {
  initialAuthenticated: boolean
  initialEmail: string | null
}

export default function AdminDashboardClient({
  initialAuthenticated,
  initialEmail,
}: AdminDashboardClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated)
  const [adminEmail, setAdminEmail] = useState(initialEmail || 'pedidos@stencil2.com')
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [refreshKey, setRefreshKey] = useState(0)
  const [composePrefill, setComposePrefill] = useState<QuickComposePayload | null>(null)

  const handleComposeEmail = useCallback((payload: QuickComposePayload) => {
    setComposePrefill(payload)
    setActiveTab('emails')
  }, [])

  const handlePrefillConsumed = useCallback(() => {
    setComposePrefill(null)
  }, [])

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' })
    setAuthenticated(false)
  }

  if (!authenticated) {
    return (
      <AdminLoginView
        onSuccess={(email) => {
          setAdminEmail(email)
          setAuthenticated(true)
        }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F2EB]">
      {/* Franja roja de marca */}
      <div className="h-[3px] bg-[#CC0000]" />

      {/* Header superior */}
      <header className="sticky top-0 z-30 bg-[#080808]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo-grenade-white.png"
              alt="STENCIL2"
              width={24}
              height={38}
              className="h-8 w-auto object-contain"
            />
            <div>
              <p className="font-bebas text-xl tracking-[0.14em] text-white leading-none">
                STENCIL2 ADMIN
              </p>
              <p className="font-code text-[9px] tracking-[0.2em] text-[#C8B89A] uppercase">
                {adminEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/documentacion"
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-white/15 hover:border-[#C8B89A] font-code text-[10px] tracking-widest uppercase text-white/75 hover:text-[#C8B89A] transition-colors"
            >
              <BookOpen size={12} /> <span className="hidden md:inline">Documentación</span>
            </Link>
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              title="Actualizar datos"
              className="p-2 border border-white/15 hover:border-white/40 text-white/65 hover:text-white transition-colors"
            >
              <RefreshCw size={14} />
            </button>
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 border border-white/15 hover:border-white/40 font-code text-[10px] tracking-widest uppercase text-white/70 hover:text-white transition-colors"
            >
              Ver tienda <ExternalLink size={11} />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-white/15 hover:border-[#CC0000] font-code text-[10px] tracking-widest uppercase text-white/70 hover:text-red-400 transition-colors"
            >
              <LogOut size={12} /> <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>

        {/* Barra de navegación de pestañas */}
        <div className="border-t border-white/[0.06] bg-[#060606]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2 px-4 py-3 font-code text-[10px] tracking-widest uppercase whitespace-nowrap border-b-2 transition-colors ${
                    active
                      ? 'border-[#CC0000] text-white font-bold'
                      : 'border-transparent text-white/45 hover:text-white/80'
                  }`}
                >
                  <Icon size={13} />
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'overview' && (
          <AdminOverviewTab
            adminEmail={adminEmail}
            refreshKey={refreshKey}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'orders' && (
          <AdminOrdersTab refreshKey={refreshKey} onComposeEmail={handleComposeEmail} />
        )}

        {activeTab === 'emails' && (
          <AdminEmailsTab
            adminEmail={adminEmail}
            refreshKey={refreshKey}
            prefill={composePrefill}
            onPrefillConsumed={handlePrefillConsumed}
          />
        )}

        {(activeTab === 'customers' ||
          activeTab === 'catalog' ||
          activeTab === 'promos' ||
          activeTab === 'support') && (
          <AdminStoreTab
            section={activeTab}
            refreshKey={refreshKey}
            onComposeEmail={handleComposeEmail}
          />
        )}
      </main>
    </div>
  )
}
