'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Search,
  Truck,
  Save,
  Mail,
  Loader2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from 'lucide-react'
import type { DbOrder, OrderStatus } from '@/types/database'

const ORDER_STATUSES: Array<{ value: OrderStatus; label: string; badge: string }> = [
  { value: 'pending', label: 'Pendiente', badge: 'text-white/50 border-white/20' },
  { value: 'paid', label: 'Pagado', badge: 'text-[#C8B89A] border-[#C8B89A]/40' },
  { value: 'processing', label: 'En preparación', badge: 'text-amber-300 border-amber-400/40' },
  { value: 'shipped', label: 'Enviado', badge: 'text-sky-300 border-sky-400/40' },
  { value: 'delivered', label: 'Entregado', badge: 'text-emerald-400 border-emerald-400/40' },
  { value: 'cancelled', label: 'Cancelado', badge: 'text-red-400 border-red-400/40' },
  { value: 'refunded', label: 'Reembolsado', badge: 'text-rose-400 border-rose-400/40' },
]

const CARRIERS = [
  'Correos Express',
  'SEUR',
  'MRW',
  'GLS',
  'Nacex',
  'DHL',
  'Correos',
  'UPS',
  'Otro',
]

export interface QuickComposePayload {
  recipient: string
  subject?: string
  eyebrow?: string
  title?: string
  bodyText?: string
  relatedOrderNumber?: string
}

interface AdminOrdersTabProps {
  refreshKey: number
  onComposeEmail: (payload: QuickComposePayload) => void
}

export default function AdminOrdersTab({ refreshKey, onComposeEmail }: AdminOrdersTabProps) {
  const [orders, setOrders] = useState<DbOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Estado del editor del pedido expandido
  const [editStatus, setEditStatus] = useState<OrderStatus>('paid')
  const [editCarrier, setEditCarrier] = useState('')
  const [editTracking, setEditTracking] = useState('')
  const [editTrackingUrl, setEditTrackingUrl] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [notifyCustomer, setNotifyCustomer] = useState(true)
  const [customMessage, setCustomMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (search.trim()) params.set('q', search.trim())
      const res = await fetch(`/api/admin/orders?${params.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      setOrders(json.orders || [])
    } catch {
      setOrders([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    loadOrders()
  }, [loadOrders, refreshKey])

  const openOrderEditor = (order: DbOrder) => {
    if (expandedId === order.id) {
      setExpandedId(null)
      return
    }
    setExpandedId(order.id)
    setEditStatus(order.status)
    setEditCarrier(order.carrier || 'Correos Express')
    setEditTracking(order.tracking_number || '')
    setEditTrackingUrl(order.tracking_url || '')
    setEditNotes(order.notes || '')
    setCustomMessage('')
    setNotifyCustomer(true)
    setFeedback(null)
  }

  const handleSaveOrder = async (order: DbOrder) => {
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: order.id,
          status: editStatus,
          carrier: editCarrier,
          tracking_number: editTracking,
          tracking_url: editTrackingUrl,
          notes: editNotes,
          notifyCustomer,
          customMessage,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'Error guardando el pedido.' })
      } else {
        setOrders((prev) => prev.map((o) => (o.id === order.id ? json.order : o)))
        const mailNote = notifyCustomer
          ? json.emailResult?.ok
            ? ' y correo enviado al cliente.'
            : ` (aviso: correo no enviado — ${json.emailResult?.error || 'revisa Resend'}).`
          : '.'
        setFeedback({ type: 'ok', text: `Pedido #${order.order_number} actualizado${mailNote}` })
        setCustomMessage('')
      }
    } catch {
      setFeedback({ type: 'err', text: 'Error de conexión al guardar.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Barra de búsqueda y filtro */}
      <div className="flex flex-col md:flex-row gap-3 border border-white/10 bg-[#0B0B0B] p-4">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nº pedido, cliente, email o nº seguimiento..."
            className="w-full bg-white/[0.04] border border-white/15 pl-9 pr-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-2 font-code text-[10px] uppercase tracking-wider border transition-colors ${
              statusFilter === 'all'
                ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
                : 'border-white/15 text-white/60 hover:text-white'
            }`}
          >
            Todos
          </button>
          {ORDER_STATUSES.map((st) => (
            <button
              key={st.value}
              type="button"
              onClick={() => setStatusFilter(st.value)}
              className={`px-2.5 py-2 font-code text-[10px] uppercase tracking-wider border transition-colors ${
                statusFilter === st.value
                  ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
                  : 'border-white/15 text-white/60 hover:text-white'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 font-code text-xs text-white/40 uppercase">
          <Loader2 size={15} className="animate-spin" /> Cargando pedidos...
        </div>
      ) : orders.length === 0 ? (
        <div className="border border-white/10 bg-[#0B0B0B] p-10 text-center font-code text-xs text-white/45">
          No hay pedidos que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isOpen = expandedId === order.id
            const stMeta = ORDER_STATUSES.find((s) => s.value === order.status) || {
              label: order.status,
              badge: 'text-white/60 border-white/20',
            }

            return (
              <div key={order.id} className="border border-white/10 bg-[#0B0B0B]">
                {/* Cabecera clicable */}
                <button
                  type="button"
                  onClick={() => openOrderEditor(order)}
                  className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-code text-sm font-bold text-[#C8B89A]">
                      #{order.order_number}
                    </span>
                    <span
                      className={`border px-2 py-0.5 font-code text-[10px] uppercase tracking-wider ${stMeta.badge}`}
                    >
                      {stMeta.label}
                    </span>
                    <span className="font-code text-xs text-white/80">
                      {order.customer_name || order.shipping_address?.name || order.customer_email}
                    </span>
                    {order.tracking_number && (
                      <span className="inline-flex items-center gap-1 font-code text-[10px] text-sky-300 bg-sky-500/10 border border-sky-400/20 px-2 py-0.5">
                        <Truck size={11} /> {order.tracking_number}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-code text-[10px] text-white/40">
                      {new Date(order.created_at).toLocaleDateString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="font-code text-sm font-bold text-white">
                      {Number(order.total).toFixed(2)} €
                    </span>
                    {isOpen ? (
                      <ChevronUp size={15} className="text-white/50" />
                    ) : (
                      <ChevronDown size={15} className="text-white/50" />
                    )}
                  </div>
                </button>

                {/* Detalle + editor de envío */}
                {isOpen && (
                  <div className="border-t border-white/10 p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 bg-[#080808]">
                    {/* Izquierda: Datos del pedido y envío */}
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                          Cliente y dirección de envío
                        </p>
                        <div className="border border-white/10 bg-[#0E0E0E] p-3.5 font-code text-xs space-y-1 text-white/80">
                          <p className="text-white font-semibold">
                            {order.shipping_address?.name || order.customer_name || 'Sin nombre'}
                          </p>
                          <p>{order.customer_email}</p>
                          {(order.customer_phone || order.shipping_address?.phone) && (
                            <p>Tel: {order.customer_phone || order.shipping_address?.phone}</p>
                          )}
                          <p className="pt-1 text-white/60">
                            {order.shipping_address?.address || 'Dirección no especificada'}
                            {order.shipping_address?.postalCode || order.shipping_address?.city
                              ? `, ${[order.shipping_address?.postalCode, order.shipping_address?.city]
                                  .filter(Boolean)
                                  .join(' ')}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                          Artículos ({Array.isArray(order.items) ? order.items.length : 0})
                        </p>
                        <div className="border border-white/10 bg-[#0E0E0E] divide-y divide-white/[0.06]">
                          {Array.isArray(order.items) && order.items.length > 0 ? (
                            order.items.map((item, idx) => (
                              <div
                                key={idx}
                                className="px-3.5 py-2.5 flex items-center justify-between font-code text-xs"
                              >
                                <div>
                                  <p className="text-white">
                                    {item.name}{' '}
                                    {item.code && (
                                      <span className="text-white/40">({item.code})</span>
                                    )}
                                  </p>
                                  {item.colorLabel && (
                                    <p className="text-[10px] text-white/45">
                                      Color: {item.colorLabel}
                                    </p>
                                  )}
                                </div>
                                <div className="text-right">
                                  <p className="text-white">
                                    x{item.quantity} ·{' '}
                                    {(Number(item.price) * Number(item.quantity)).toFixed(2)} €
                                  </p>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="p-3.5 font-code text-xs text-white/40">
                              Sin detalle de artículos.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-code text-[11px] text-white/55">
                        <span>
                          Subtotal: {Number(order.subtotal).toFixed(2)} € · Envío:{' '}
                          {Number(order.shipping) <= 0
                            ? 'GRATIS'
                            : `${Number(order.shipping).toFixed(2)} €`}
                          {Number(order.discount) > 0
                            ? ` · Dto: -${Number(order.discount).toFixed(2)} € (${order.promo_code || ''})`
                            : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onComposeEmail({
                              recipient: order.customer_email,
                              subject: `Sobre tu pedido #${order.order_number} — STENCIL2`,
                              eyebrow: `PEDIDO #${order.order_number}`,
                              title: `Actualización sobre tu pedido #${order.order_number}`,
                              bodyText: `Hola ${order.customer_name || 'Cliente'},\n\nTe escribimos desde el equipo de STENCIL2 en relación con tu pedido **#${order.order_number}**.`,
                              relatedOrderNumber: order.order_number,
                            })
                          }
                          className="inline-flex items-center gap-1.5 border border-white/20 hover:border-[#C8B89A] px-3 py-1.5 text-[10px] text-white hover:text-[#C8B89A] uppercase tracking-wider transition-colors"
                        >
                          <Mail size={12} /> Redactar correo libre
                        </button>
                      </div>
                    </div>

                    {/* Derecha: Gestión de envío y tracking */}
                    <div className="space-y-3.5 border border-white/10 bg-[#0E0E0E] p-4">
                      <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase flex items-center gap-1.5">
                        <Truck size={13} /> Seguimiento y estado del envío
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block font-code text-[10px] text-white/45 uppercase">
                            Estado
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                            className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white focus:outline-none focus:border-[#C8B89A]"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="block font-code text-[10px] text-white/45 uppercase">
                            Transportista
                          </label>
                          <select
                            value={editCarrier}
                            onChange={(e) => setEditCarrier(e.target.value)}
                            className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white focus:outline-none focus:border-[#C8B89A]"
                          >
                            <option value="">Sin asignar</option>
                            {CARRIERS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block font-code text-[10px] text-white/45 uppercase">
                            Nº de seguimiento (Tracking)
                          </label>
                          <input
                            type="text"
                            value={editTracking}
                            onChange={(e) => setEditTracking(e.target.value)}
                            placeholder="Ej. ES1234567890"
                            className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block font-code text-[10px] text-white/45 uppercase">
                            URL de seguimiento (opcional)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="url"
                              value={editTrackingUrl}
                              onChange={(e) => setEditTrackingUrl(e.target.value)}
                              placeholder="https://..."
                              className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
                            />
                            {editTrackingUrl && (
                              <a
                                href={editTrackingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 border border-white/15 flex items-center text-white/60 hover:text-white"
                                title="Abrir enlace"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block font-code text-[10px] text-white/45 uppercase">
                          Notas internas
                        </label>
                        <textarea
                          rows={2}
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Notas internas de almacén o envío..."
                          className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
                        />
                      </div>

                      <div className="border-t border-white/10 pt-3 space-y-2.5">
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={notifyCustomer}
                            onChange={(e) => setNotifyCustomer(e.target.checked)}
                            className="accent-[#C8B89A]"
                          />
                          <span className="font-code text-[11px] text-white/85">
                            Notificar al cliente por email (diseño oficial STENCIL2)
                          </span>
                        </label>

                        {notifyCustomer && (
                          <input
                            type="text"
                            value={customMessage}
                            onChange={(e) => setCustomMessage(e.target.value)}
                            placeholder="Mensaje adicional opcional para incluir en el correo..."
                            className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
                          />
                        )}
                      </div>

                      {feedback && (
                        <div
                          className={`px-3 py-2 border font-code text-[11px] flex items-center gap-2 ${
                            feedback.type === 'ok'
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-[#CC0000]/40 bg-[#CC0000]/10 text-red-300'
                          }`}
                        >
                          {feedback.type === 'ok' && <CheckCircle2 size={13} />}
                          {feedback.text}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveOrder(order)}
                        className="w-full bg-[#F5F2EB] text-[#080808] hover:bg-white font-code text-xs font-bold tracking-[0.18em] uppercase py-2.5 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {saving ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Save size={14} />
                        )}
                        {notifyCustomer ? 'GUARDAR Y ENVIAR CORREO' : 'GUARDAR CAMBIOS'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
