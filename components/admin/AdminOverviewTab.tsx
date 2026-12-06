'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  TrendingUp,
  Package,
  Truck,
  Users,
  Mail,
  AlertTriangle,
  Download,
  Send,
  Loader2,
  CheckCircle2,
} from 'lucide-react'
import type { DbOrder } from '@/types/database'

interface OverviewData {
  configured: boolean
  periodLabel: string
  kpis: {
    totalRevenue: number
    paidOrdersCount: number
    totalOrdersCount: number
    avgOrderValue: number
    pendingShipmentCount: number
    shippedCount: number
    deliveredCount: number
    totalCustomers: number
    activeNewsletterCount: number
    unreadContactsCount: number
    pendingDistributorsCount: number
    lowStockCount: number
  }
  statusBreakdown: Record<string, number>
  dailySeries: Array<{ date: string; label: string; revenue: number; orders: number }>
  topProducts: Array<{ name: string; code: string; qty: number; revenue: number }>
  lowStockProducts: Array<{ id: string; code: string; name: string; stock: number }>
  recentOrders: DbOrder[]
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: 'Pendiente', color: 'text-white/50 border-white/20' },
  paid: { label: 'Pagado', color: 'text-[#C8B89A] border-[#C8B89A]/40' },
  processing: { label: 'Preparando', color: 'text-amber-300 border-amber-400/40' },
  shipped: { label: 'Enviado', color: 'text-sky-300 border-sky-400/40' },
  delivered: { label: 'Entregado', color: 'text-emerald-400 border-emerald-400/40' },
  cancelled: { label: 'Cancelado', color: 'text-red-400 border-red-400/40' },
  refunded: { label: 'Reembolsado', color: 'text-rose-400 border-rose-400/40' },
}

interface AdminOverviewTabProps {
  adminEmail: string
  refreshKey: number
  onNavigateTab: (tab: 'orders' | 'emails' | 'catalog' | 'support') => void
}

function triggerExcelDownload(url: string, fallbackFilename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = fallbackFilename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export default function AdminOverviewTab({
  adminEmail,
  refreshKey,
  onNavigateTab,
}: AdminOverviewTabProps) {
  const [days, setDays] = useState<'7' | '30' | '90' | 'all'>('30')
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sendingReport, setSendingReport] = useState(false)
  const [reportMsg, setReportMsg] = useState<string | null>(null)
  const [exporting, setExporting] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/overview?days=${days}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Error cargando métricas')
      setData(json)
    } catch (err: any) {
      setError(err?.message || 'Error cargando resumen')
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => {
    loadData()
  }, [loadData, refreshKey])

  const handleSendReportEmail = async () => {
    setSendingReport(true)
    setReportMsg(null)
    try {
      const res = await fetch('/api/admin/overview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days, to: adminEmail }),
      })
      const json = await res.json()
      if (!res.ok) {
        setReportMsg(`Error: ${json.error || 'No se pudo enviar el reporte'}`)
      } else {
        setReportMsg(`Reporte enviado a ${json.to || adminEmail}`)
      }
    } catch {
      setReportMsg('Error de conexión enviando el reporte.')
    } finally {
      setSendingReport(false)
    }
  }

  const handleExportOrdersExcel = async () => {
    setExporting('orders')
    try {
      triggerExcelDownload(
        '/api/admin/export?type=orders',
        `STENCIL2-Pedidos-${new Date().toISOString().slice(0, 10)}.xlsx`
      )
    } finally {
      setTimeout(() => setExporting(null), 800)
    }
  }

  const handleExportSubscribersExcel = async () => {
    setExporting('subscribers')
    try {
      triggerExcelDownload(
        '/api/admin/export?type=newsletter',
        `STENCIL2-Comunidad-${new Date().toISOString().slice(0, 10)}.xlsx`
      )
    } finally {
      setTimeout(() => setExporting(null), 800)
    }
  }

  if (loading && !data) {
    return (
      <div className="py-20 flex items-center justify-center gap-3 text-white/40 font-code text-xs uppercase tracking-widest">
        <Loader2 size={16} className="animate-spin" /> Cargando métricas...
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="border border-[#CC0000]/40 bg-[#CC0000]/10 p-6 font-code text-xs text-red-300">
        {error || 'No se pudieron cargar los datos.'}
      </div>
    )
  }

  const maxRev = Math.max(1, ...data.dailySeries.map((d) => d.revenue))

  return (
    <div className="space-y-6">
      {/* Toolbar periodo + acciones de reportes */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-white/10 bg-[#0B0B0B] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-code text-[10px] tracking-widest text-white/40 uppercase mr-1">
            Periodo:
          </span>
          {(
            [
              { id: '7', label: '7 días' },
              { id: '30', label: '30 días' },
              { id: '90', label: '90 días' },
              { id: 'all', label: 'Todo' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setDays(p.id)}
              className={`px-3 py-1.5 font-code text-[10px] tracking-widest uppercase border transition-colors ${
                days === p.id
                  ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
                  : 'border-white/15 text-white/60 hover:text-white hover:border-white/40'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportOrdersExcel}
            disabled={exporting === 'orders'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 hover:border-[#C8B89A] font-code text-[10px] tracking-widest uppercase text-white/80 hover:text-white transition-colors"
          >
            {exporting === 'orders' ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Download size={12} />
            )}
            Excel Pedidos (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportSubscribersExcel}
            disabled={exporting === 'subscribers'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 hover:border-[#C8B89A] font-code text-[10px] tracking-widest uppercase text-white/80 hover:text-white transition-colors"
          >
            {exporting === 'subscribers' ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Download size={12} />
            )}
            Excel Comunidad (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleSendReportEmail}
            disabled={sendingReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F5F2EB] text-[#080808] hover:bg-white font-code text-[10px] font-bold tracking-widest uppercase transition-colors disabled:opacity-50"
          >
            {sendingReport ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
            Recibir reporte por email
          </button>
        </div>
      </div>

      {reportMsg && (
        <div className="flex items-center gap-2 border border-[#C8B89A]/40 bg-[#C8B89A]/10 px-4 py-2.5 font-code text-xs text-[#F5F2EB]">
          <CheckCircle2 size={14} className="text-[#C8B89A] flex-shrink-0" />
          {reportMsg}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-white/10 bg-[#0B0B0B] p-5 space-y-2">
          <div className="flex items-center justify-between text-white/40">
            <span className="font-code text-[10px] tracking-widest uppercase">Ingresos (IVA incl.)</span>
            <TrendingUp size={15} className="text-[#C8B89A]" />
          </div>
          <p className="font-bebas text-4xl tracking-wider text-white">
            {data.kpis.totalRevenue.toFixed(2)} €
          </p>
          <p className="font-code text-[10px] text-white/40">
            Ticket medio: {data.kpis.avgOrderValue.toFixed(2)} €
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left border border-white/10 hover:border-white/30 bg-[#0B0B0B] p-5 space-y-2 transition-colors"
        >
          <div className="flex items-center justify-between text-white/40">
            <span className="font-code text-[10px] tracking-widest uppercase">Pedidos confirmados</span>
            <Package size={15} className="text-[#C8B89A]" />
          </div>
          <p className="font-bebas text-4xl tracking-wider text-white">
            {data.kpis.paidOrdersCount}
          </p>
          <p className="font-code text-[10px] text-white/40">
            {data.kpis.shippedCount} enviados · {data.kpis.deliveredCount} entregados
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className={`text-left border bg-[#0B0B0B] p-5 space-y-2 transition-colors ${
            data.kpis.pendingShipmentCount > 0
              ? 'border-[#CC0000]/50 hover:border-[#CC0000]'
              : 'border-white/10 hover:border-white/30'
          }`}
        >
          <div className="flex items-center justify-between text-white/40">
            <span className="font-code text-[10px] tracking-widest uppercase">Pendientes de envío</span>
            <Truck
              size={15}
              className={data.kpis.pendingShipmentCount > 0 ? 'text-[#CC0000]' : 'text-[#C8B89A]'}
            />
          </div>
          <p className="font-bebas text-4xl tracking-wider text-white">
            {data.kpis.pendingShipmentCount}
          </p>
          <p className="font-code text-[10px] text-white/40">
            Pagados o en preparación
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('support')}
          className="text-left border border-white/10 hover:border-white/30 bg-[#0B0B0B] p-5 space-y-2 transition-colors"
        >
          <div className="flex items-center justify-between text-white/40">
            <span className="font-code text-[10px] tracking-widest uppercase">Comunidad & Soporte</span>
            <Users size={15} className="text-[#C8B89A]" />
          </div>
          <p className="font-bebas text-4xl tracking-wider text-white">
            {data.kpis.activeNewsletterCount}
          </p>
          <p className="font-code text-[10px] text-white/40">
            {data.kpis.totalCustomers} clientes · {data.kpis.unreadContactsCount} msg ·{' '}
            {data.kpis.pendingDistributorsCount} B2B
          </p>
        </button>
      </div>

      {/* Gráfica diaria + Top modelos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 border border-white/10 bg-[#0B0B0B] p-5 space-y-4 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                Evolución diaria
              </p>
              <h2 className="font-bebas text-2xl tracking-wider text-white">
                INGRESOS Y PEDIDOS
              </h2>
            </div>
            <span className="font-code text-[10px] text-white/35 uppercase flex-shrink-0">
              Últimos {data.dailySeries.length} días
            </span>
          </div>

          <div className="space-y-2">
            <div className="h-44 w-full flex items-end gap-1 pt-6 overflow-hidden">
              {data.dailySeries.map((day) => {
                const heightPct =
                  day.revenue > 0 ? Math.max(8, Math.round((day.revenue / maxRev) * 100)) : 2
                return (
                  <div
                    key={day.date}
                    className="relative flex-1 min-w-0 h-full flex flex-col items-center justify-end group"
                    title={`${day.date}: ${day.revenue.toFixed(2)} € (${day.orders} pedidos)`}
                  >
                    <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 font-code text-[9px] text-[#C8B89A] bg-[#0B0B0B] px-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                      {day.revenue > 0 ? `${day.revenue.toFixed(0)}€` : '0€'}
                    </span>
                    <div
                      className={`w-full transition-colors ${
                        day.revenue > 0
                          ? 'bg-[#C8B89A] group-hover:bg-white'
                          : 'bg-white/10'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                )
              })}
            </div>

            {/* Eje X limpio sin desbordamiento */}
            {data.dailySeries.length > 0 && (
              <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 font-code text-[9px] text-white/40">
                {(() => {
                  const total = data.dailySeries.length
                  const step = total > 15 ? 5 : total > 7 ? 2 : 1
                  return data.dailySeries
                    .filter((_, idx) => idx === 0 || idx === total - 1 || idx % step === 0)
                    .map((d) => <span key={d.date}>{d.label}</span>)
                })()}
              </div>
            )}
          </div>
        </div>

        <div className="border border-white/10 bg-[#0B0B0B] p-5 space-y-4">
          <div>
            <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
              Rendimiento
            </p>
            <h2 className="font-bebas text-2xl tracking-wider text-white">TOP MODELOS</h2>
          </div>

          {data.topProducts.length === 0 ? (
            <p className="font-code text-xs text-white/40 py-6">
              Aún no hay ventas confirmadas en este periodo.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topProducts.map((p, idx) => (
                <div
                  key={`${p.code}-${idx}`}
                  className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 last:border-0"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-code text-xs text-white truncate">{p.name}</p>
                    {p.code && (
                      <p className="font-code text-[10px] text-white/40 uppercase">{p.code}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-code text-xs text-[#C8B89A] font-bold">
                      {p.revenue.toFixed(2)} €
                    </p>
                    <p className="font-code text-[10px] text-white/40">{p.qty} uds</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Alertas de stock bajo + Últimos pedidos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="border border-white/10 bg-[#0B0B0B] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                Inventario
              </p>
              <h2 className="font-bebas text-2xl tracking-wider text-white flex items-center gap-2">
                STOCK BAJO
                {data.lowStockProducts.length > 0 && (
                  <AlertTriangle size={16} className="text-[#CC0000]" />
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('catalog')}
              className="font-code text-[10px] text-white/50 hover:text-white uppercase underline"
            >
              Gestionar
            </button>
          </div>

          {data.lowStockProducts.length === 0 ? (
            <p className="font-code text-xs text-white/45">
              Todos los modelos activos tienen 10 o más unidades en stock.
            </p>
          ) : (
            <div className="space-y-2">
              {data.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                >
                  <div>
                    <p className="font-code text-xs text-white">{p.name}</p>
                    <p className="font-code text-[10px] text-white/40">{p.code}</p>
                  </div>
                  <span className="font-code text-xs font-bold text-[#CC0000]">
                    {p.stock} uds
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 border border-white/10 bg-[#0B0B0B] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                Actividad reciente
              </p>
              <h2 className="font-bebas text-2xl tracking-wider text-white">ÚLTIMOS PEDIDOS</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="font-code text-[10px] text-white/50 hover:text-white uppercase underline"
            >
              Ver todos
            </button>
          </div>

          {data.recentOrders.length === 0 ? (
            <p className="font-code text-xs text-white/45 py-4">
              Todavía no hay pedidos registrados.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 font-code text-[10px] tracking-widest text-white/40 uppercase">
                    <th className="py-2 pr-3">Pedido</th>
                    <th className="py-2 pr-3">Cliente</th>
                    <th className="py-2 pr-3">Estado</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-code text-xs">
                  {data.recentOrders.map((o) => {
                    const st = STATUS_LABELS[o.status] || {
                      label: o.status,
                      color: 'text-white/60 border-white/20',
                    }
                    return (
                      <tr key={o.id} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 pr-3 text-[#C8B89A] font-bold">#{o.order_number}</td>
                        <td className="py-2.5 pr-3 text-white/80 truncate max-w-[200px]">
                          {o.customer_name || o.customer_email}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${st.color}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="py-2.5 text-right text-white">
                          {Number(o.total).toFixed(2)} €
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Acceso directo al estudio de correos */}
      <div className="border border-white/10 bg-[#0B0B0B] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Mail size={18} className="text-[#C8B89A] mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-code text-xs text-white uppercase tracking-wider">
              Estudio de Correos STENCIL2
            </p>
            <p className="font-code text-[11px] text-white/45 mt-0.5">
              Redacta campañas, ofertas o comunicados con el diseño oficial negro/crema y vista previa en vivo.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('emails')}
          className="px-4 py-2 bg-[#F5F2EB] text-[#080808] hover:bg-white font-code text-[10px] font-bold tracking-widest uppercase transition-colors flex-shrink-0"
        >
          Abrir estudio de correos
        </button>
      </div>
    </div>
  )
}
