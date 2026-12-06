'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Mail,
  Save,
  Plus,
  Loader2,
  CheckCircle2,
  Users,
  Glasses,
  Tag,
  MessageSquare,
  Building2,
} from 'lucide-react'
import type {
  DbProduct,
  DbPromoCode,
  DbContactMessage,
  DbDistributorLead,
  DbNewsletterSubscriber,
  DbProfile,
} from '@/types/database'
import type { QuickComposePayload } from './AdminOrdersTab'

type StoreSection = 'customers' | 'catalog' | 'promos' | 'support'

interface EnrichedCustomer extends DbProfile {
  orderCount: number
  totalSpent: number
  lastOrderAt: string | null
}

interface AdminStoreTabProps {
  section: StoreSection
  refreshKey: number
  onComposeEmail: (payload: QuickComposePayload) => void
}

export default function AdminStoreTab({
  section,
  refreshKey,
  onComposeEmail,
}: AdminStoreTabProps) {
  const [loading, setLoading] = useState(true)

  // Clientes & Newsletter
  const [customers, setCustomers] = useState<EnrichedCustomer[]>([])
  const [subscribers, setSubscribers] = useState<DbNewsletterSubscriber[]>([])
  const [customerView, setCustomerView] = useState<'customers' | 'newsletter'>('customers')

  // Catálogo
  const [products, setProducts] = useState<DbProduct[]>([])
  const [productDrafts, setProductDrafts] = useState<
    Record<string, { stock: string; price: string; is_active: boolean; is_featured: boolean }>
  >({})
  const [savingProductId, setSavingProductId] = useState<string | null>(null)
  const [savedProductId, setSavedProductId] = useState<string | null>(null)

  // Cupones
  const [promos, setPromos] = useState<DbPromoCode[]>([])
  const [newCode, setNewCode] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newType, setNewType] = useState<'percent' | 'fixed' | 'free_shipping'>('percent')
  const [newValue, setNewValue] = useState('10')
  const [newMinOrder, setNewMinOrder] = useState('0')
  const [newMaxUses, setNewMaxUses] = useState('')
  const [creatingPromo, setCreatingPromo] = useState(false)
  const [promoMsg, setPromoMsg] = useState<string | null>(null)

  // Soporte & B2B
  const [messages, setMessages] = useState<DbContactMessage[]>([])
  const [distributors, setDistributors] = useState<DbDistributorLead[]>([])
  const [supportView, setSupportView] = useState<'contacts' | 'b2b'>('contacts')

  const loadSection = useCallback(async () => {
    setLoading(true)
    try {
      if (section === 'customers') {
        const res = await fetch('/api/admin/customers', { cache: 'no-store' })
        const json = await res.json()
        setCustomers(json.customers || [])
        setSubscribers(json.subscribers || [])
      } else if (section === 'catalog') {
        const res = await fetch('/api/admin/products', { cache: 'no-store' })
        const json = await res.json()
        const list: DbProduct[] = json.products || []
        setProducts(list)
        const drafts: Record<
          string,
          { stock: string; price: string; is_active: boolean; is_featured: boolean }
        > = {}
        for (const p of list) {
          drafts[p.id] = {
            stock: String(p.stock),
            price: Number(p.price).toFixed(2),
            is_active: p.is_active,
            is_featured: p.is_featured,
          }
        }
        setProductDrafts(drafts)
      } else if (section === 'promos') {
        const res = await fetch('/api/admin/promos', { cache: 'no-store' })
        const json = await res.json()
        setPromos(json.promos || [])
      } else if (section === 'support') {
        const res = await fetch('/api/admin/support', { cache: 'no-store' })
        const json = await res.json()
        setMessages(json.messages || [])
        setDistributors(json.distributors || [])
      }
    } finally {
      setLoading(false)
    }
  }, [section])

  useEffect(() => {
    loadSection()
  }, [loadSection, refreshKey])

  const handleSaveProduct = async (productId: string) => {
    const draft = productDrafts[productId]
    if (!draft) return
    setSavingProductId(productId)
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: productId,
          stock: parseInt(draft.stock, 10),
          price: parseFloat(draft.price),
          is_active: draft.is_active,
          is_featured: draft.is_featured,
        }),
      })
      const json = await res.json()
      if (res.ok && json.product) {
        setProducts((prev) => prev.map((p) => (p.id === productId ? json.product : p)))
        setSavedProductId(productId)
        setTimeout(() => setSavedProductId(null), 2000)
      }
    } finally {
      setSavingProductId(null)
    }
  }

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCode.trim() || creatingPromo) return
    setCreatingPromo(true)
    setPromoMsg(null)
    try {
      const res = await fetch('/api/admin/promos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newCode.trim().toUpperCase(),
          description: newDesc.trim() || null,
          discount_type: newType,
          discount_value: newType === 'free_shipping' ? 0 : Number(newValue),
          min_order_amount: Number(newMinOrder) || 0,
          max_uses: newMaxUses.trim() ? Number(newMaxUses) : null,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setPromoMsg(`Error: ${json.error || 'No se pudo crear el cupón'}`)
      } else {
        setPromos((prev) => [json.promo, ...prev])
        setNewCode('')
        setNewDesc('')
        setNewMaxUses('')
        setPromoMsg(`Cupón ${json.promo.code} creado correctamente.`)
      }
    } finally {
      setCreatingPromo(false)
    }
  }

  const handleTogglePromo = async (promo: DbPromoCode) => {
    const res = await fetch('/api/admin/promos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: promo.id, is_active: !promo.is_active }),
    })
    const json = await res.json()
    if (res.ok && json.promo) {
      setPromos((prev) => prev.map((p) => (p.id === promo.id ? json.promo : p)))
    }
  }

  const handleUpdateSupportStatus = async (
    type: 'contact' | 'distributor',
    id: string,
    status: string
  ) => {
    const res = await fetch('/api/admin/support', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, status }),
    })
    const json = await res.json()
    if (res.ok && json.item) {
      if (type === 'contact') {
        setMessages((prev) => prev.map((m) => (m.id === id ? json.item : m)))
      } else {
        setDistributors((prev) => prev.map((d) => (d.id === id ? json.item : d)))
      }
    }
  }

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 font-code text-xs text-white/40 uppercase">
        <Loader2 size={15} className="animate-spin" /> Cargando...
      </div>
    )
  }

  // ==================== CLIENTES & NEWSLETTER ====================
  if (section === 'customers') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2 border border-white/10 bg-[#0B0B0B] p-3">
          <button
            type="button"
            onClick={() => setCustomerView('customers')}
            className={`px-4 py-2 font-code text-[10px] uppercase tracking-widest border flex items-center gap-1.5 ${
              customerView === 'customers'
                ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
                : 'border-white/15 text-white/60 hover:text-white'
            }`}
          >
            <Users size={12} /> Clientes ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setCustomerView('newsletter')}
            className={`px-4 py-2 font-code text-[10px] uppercase tracking-widest border flex items-center gap-1.5 ${
              customerView === 'newsletter'
                ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
                : 'border-white/15 text-white/60 hover:text-white'
            }`}
          >
            <Mail size={12} /> Newsletter ({subscribers.filter((s) => s.is_active).length} activos /{' '}
            {subscribers.length})
          </button>
        </div>

        {customerView === 'customers' ? (
          <div className="border border-white/10 bg-[#0B0B0B] overflow-x-auto">
            <table className="w-full text-left border-collapse font-code text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] tracking-widest text-white/40 uppercase">
                  <th className="p-3.5">Cliente</th>
                  <th className="p-3.5">Nivel</th>
                  <th className="p-3.5">Puntos S2</th>
                  <th className="p-3.5">Pedidos</th>
                  <th className="p-3.5 text-right">Gastado</th>
                  <th className="p-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-white/40">
                      Aún no hay clientes registrados.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.02]">
                      <td className="p-3.5">
                        <p className="text-white">{c.full_name || 'Sin nombre'}</p>
                        <p className="text-[10px] text-white/45">{c.email}</p>
                      </td>
                      <td className="p-3.5 uppercase text-[10px] text-[#C8B89A]">{c.tier}</td>
                      <td className="p-3.5 text-white/75">{c.loyalty_points} pts</td>
                      <td className="p-3.5 text-white/75">{c.orderCount}</td>
                      <td className="p-3.5 text-right text-white font-bold">
                        {c.totalSpent.toFixed(2)} €
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onComposeEmail({
                              recipient: c.email,
                              subject: 'Mensaje de STENCIL2',
                              eyebrow: 'CLUB STENCIL2',
                              title: `Hola ${c.full_name || ''}`.trim(),
                              bodyText: `Hola ${c.full_name || ''},\n\nGracias por formar parte de la comunidad STENCIL2.`,
                            })
                          }
                          className="inline-flex items-center gap-1 border border-white/20 hover:border-[#C8B89A] px-2.5 py-1 text-[10px] text-white/75 hover:text-[#C8B89A] uppercase"
                        >
                          <Mail size={11} /> Escribir
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="border border-white/10 bg-[#0B0B0B] overflow-x-auto">
            <table className="w-full text-left border-collapse font-code text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] tracking-widest text-white/40 uppercase">
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5">Cupón enviado</th>
                  <th className="p-3.5">Origen</th>
                  <th className="p-3.5 text-right">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-white/40">
                      Aún no hay suscriptores en el newsletter.
                    </td>
                  </tr>
                ) : (
                  subscribers.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="p-3.5 text-white">{s.email}</td>
                      <td className="p-3.5">
                        <span
                          className={`border px-2 py-0.5 text-[10px] uppercase ${
                            s.is_active
                              ? 'border-emerald-500/40 text-emerald-400'
                              : 'border-white/20 text-white/40'
                          }`}
                        >
                          {s.is_active ? 'Activo' : 'Baja'}
                        </span>
                      </td>
                      <td className="p-3.5 text-[#C8B89A]">{s.promo_code_sent || '—'}</td>
                      <td className="p-3.5 text-white/50 uppercase text-[10px]">
                        {s.source || 'footer'}
                      </td>
                      <td className="p-3.5 text-right text-white/45">
                        {new Date(s.created_at).toLocaleDateString('es-ES')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  // ==================== CATÁLOGO & STOCK ====================
  if (section === 'catalog') {
    return (
      <div className="border border-white/10 bg-[#0B0B0B] overflow-x-auto">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-bebas text-2xl tracking-wider text-white flex items-center gap-2">
            <Glasses size={18} className="text-[#C8B89A]" /> CATÁLOGO DE GAFAS ({products.length})
          </h2>
          <span className="font-code text-[10px] text-white/40 uppercase">
            Edición rápida de precio, stock y visibilidad
          </span>
        </div>

        <table className="w-full text-left border-collapse font-code text-xs">
          <thead>
            <tr className="border-b border-white/10 text-[10px] tracking-widest text-white/40 uppercase">
              <th className="p-3.5">Modelo</th>
              <th className="p-3.5">Género</th>
              <th className="p-3.5">Precio (€)</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Activo</th>
              <th className="p-3.5">Destacado</th>
              <th className="p-3.5 text-right">Guardar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {products.map((p) => {
              const draft = productDrafts[p.id] || {
                stock: String(p.stock),
                price: Number(p.price).toFixed(2),
                is_active: p.is_active,
                is_featured: p.is_featured,
              }
              const lowStock = Number(draft.stock) < 10
              return (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="p-3.5">
                    <p className="text-white font-semibold">{p.name}</p>
                    <p className="text-[10px] text-[#C8B89A]">{p.code}</p>
                  </td>
                  <td className="p-3.5 uppercase text-[10px] text-white/60">{p.gender}</td>
                  <td className="p-3.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={draft.price}
                      onChange={(e) =>
                        setProductDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, price: e.target.value },
                        }))
                      }
                      className="w-24 bg-[#050505] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#C8B89A]"
                    />
                  </td>
                  <td className="p-3.5">
                    <input
                      type="number"
                      min="0"
                      value={draft.stock}
                      onChange={(e) =>
                        setProductDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, stock: e.target.value },
                        }))
                      }
                      className={`w-20 bg-[#050505] border px-2.5 py-1.5 text-xs focus:outline-none ${
                        lowStock
                          ? 'border-[#CC0000]/70 text-red-300'
                          : 'border-white/15 text-white focus:border-[#C8B89A]'
                      }`}
                    />
                  </td>
                  <td className="p-3.5">
                    <input
                      type="checkbox"
                      checked={draft.is_active}
                      onChange={(e) =>
                        setProductDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, is_active: e.target.checked },
                        }))
                      }
                      className="accent-[#C8B89A]"
                    />
                  </td>
                  <td className="p-3.5">
                    <input
                      type="checkbox"
                      checked={draft.is_featured}
                      onChange={(e) =>
                        setProductDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, is_featured: e.target.checked },
                        }))
                      }
                      className="accent-[#C8B89A]"
                    />
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      disabled={savingProductId === p.id}
                      onClick={() => handleSaveProduct(p.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F2EB] text-[#080808] hover:bg-white font-bold text-[10px] uppercase tracking-wider disabled:opacity-50"
                    >
                      {savingProductId === p.id ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : savedProductId === p.id ? (
                        <CheckCircle2 size={12} />
                      ) : (
                        <Save size={12} />
                      )}
                      {savedProductId === p.id ? 'OK' : 'Guardar'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  // ==================== CUPONES PROMOCIONALES ====================
  if (section === 'promos') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={handleCreatePromo}
          className="border border-white/10 bg-[#0B0B0B] p-5 space-y-4"
        >
          <h2 className="font-bebas text-2xl tracking-wider text-white flex items-center gap-2">
            <Tag size={16} className="text-[#C8B89A]" /> CREAR NUEVO CUPÓN
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input
              type="text"
              required
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="S2-VERANO15"
              className="bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as any)}
              className="bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white focus:outline-none focus:border-[#C8B89A]"
            >
              <option value="percent">% Descuento</option>
              <option value="fixed">€ Fijo</option>
              <option value="free_shipping">Envío gratis</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="0"
              disabled={newType === 'free_shipping'}
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="Valor (ej. 15)"
              className="bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white disabled:opacity-40 focus:outline-none focus:border-[#C8B89A]"
            />
            <input
              type="number"
              min="0"
              value={newMinOrder}
              onChange={(e) => setNewMinOrder(e.target.value)}
              placeholder="Pedido mín. (€)"
              className="bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white focus:outline-none focus:border-[#C8B89A]"
            />
            <input
              type="number"
              min="1"
              value={newMaxUses}
              onChange={(e) => setNewMaxUses(e.target.value)}
              placeholder="Máx. usos (opc.)"
              className="bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
            />
            <button
              type="submit"
              disabled={creatingPromo}
              className="bg-[#F5F2EB] text-[#080808] hover:bg-white font-code text-[10px] font-bold tracking-widest uppercase py-2 flex items-center justify-center gap-1.5"
            >
              {creatingPromo ? <Loader2 size={12} className="animate-spin" /> : <Plus size={13} />}
              Crear cupón
            </button>
          </div>
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Descripción interna opcional (ej. Campaña verano Instagram)"
            className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
          />
          {promoMsg && <p className="font-code text-xs text-[#C8B89A]">{promoMsg}</p>}
        </form>

        <div className="border border-white/10 bg-[#0B0B0B] overflow-x-auto">
          <table className="w-full text-left border-collapse font-code text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] tracking-widest text-white/40 uppercase">
                <th className="p-3.5">Código</th>
                <th className="p-3.5">Descuento</th>
                <th className="p-3.5">Mínimo</th>
                <th className="p-3.5">Usos</th>
                <th className="p-3.5">Estado</th>
                <th className="p-3.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {promos.map((promo) => (
                <tr key={promo.id} className="hover:bg-white/[0.02]">
                  <td className="p-3.5">
                    <p className="text-[#C8B89A] font-bold tracking-wider">{promo.code}</p>
                    {promo.description && (
                      <p className="text-[10px] text-white/45">{promo.description}</p>
                    )}
                  </td>
                  <td className="p-3.5 text-white">
                    {promo.discount_type === 'percent'
                      ? `${promo.discount_value}%`
                      : promo.discount_type === 'free_shipping'
                        ? 'Envío gratis'
                        : `${Number(promo.discount_value).toFixed(2)} €`}
                  </td>
                  <td className="p-3.5 text-white/60">
                    {Number(promo.min_order_amount).toFixed(2)} €
                  </td>
                  <td className="p-3.5 text-white/75">
                    {promo.used_count} / {promo.max_uses ?? '∞'}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`border px-2 py-0.5 text-[10px] uppercase ${
                        promo.is_active
                          ? 'border-emerald-500/40 text-emerald-400'
                          : 'border-white/20 text-white/40'
                      }`}
                    >
                      {promo.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleTogglePromo(promo)}
                      className="border border-white/20 hover:border-white px-3 py-1 text-[10px] uppercase text-white/75 hover:text-white"
                    >
                      {promo.is_active ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // ==================== SOPORTE & DISTRIBUIDORES B2B ====================
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 border border-white/10 bg-[#0B0B0B] p-3">
        <button
          type="button"
          onClick={() => setSupportView('contacts')}
          className={`px-4 py-2 font-code text-[10px] uppercase tracking-widest border flex items-center gap-1.5 ${
            supportView === 'contacts'
              ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
              : 'border-white/15 text-white/60 hover:text-white'
          }`}
        >
          <MessageSquare size={12} /> Mensajes Contacto ({messages.length})
        </button>
        <button
          type="button"
          onClick={() => setSupportView('b2b')}
          className={`px-4 py-2 font-code text-[10px] uppercase tracking-widest border flex items-center gap-1.5 ${
            supportView === 'b2b'
              ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
              : 'border-white/15 text-white/60 hover:text-white'
          }`}
        >
          <Building2 size={12} /> Distribuidores B2B ({distributors.length})
        </button>
      </div>

      {supportView === 'contacts' ? (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="border border-white/10 bg-[#0B0B0B] p-8 text-center font-code text-xs text-white/40">
              No hay mensajes de contacto recibidos.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="border border-white/10 bg-[#0B0B0B] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-code text-xs text-white font-bold">
                      {m.name || 'Sin nombre'}{' '}
                      <span className="text-[#C8B89A] font-normal">({m.email})</span>
                    </p>
                    <p className="font-code text-[10px] text-white/40">
                      {new Date(m.created_at).toLocaleString('es-ES')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={(e) => handleUpdateSupportStatus('contact', m.id, e.target.value)}
                      className="bg-[#050505] border border-white/15 px-2.5 py-1.5 font-code text-[10px] uppercase text-white"
                    >
                      <option value="new">Nuevo</option>
                      <option value="in_progress">En curso</option>
                      <option value="resolved">Resuelto</option>
                      <option value="archived">Archivado</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onComposeEmail({
                          recipient: m.email,
                          subject: 'Respuesta a tu consulta — STENCIL2',
                          eyebrow: 'ATENCIÓN AL CLIENTE',
                          title: `Hola ${m.name || ''}`.trim() || 'Respuesta de STENCIL2',
                          bodyText: `Hola ${m.name || ''},\n\nGracias por escribirnos a STENCIL2. En respuesta a tu consulta:\n\n[Tu respuesta aquí]\n\nUn saludo,\nEquipo STENCIL2`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 bg-[#F5F2EB] text-[#080808] hover:bg-white px-3 py-1.5 font-code text-[10px] font-bold uppercase tracking-wider"
                    >
                      <Mail size={11} /> Responder
                    </button>
                  </div>
                </div>
                <p className="font-code text-xs text-white/80 whitespace-pre-wrap border-l-2 border-[#C8B89A]/50 pl-3.5 py-1">
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {distributors.length === 0 ? (
            <div className="border border-white/10 bg-[#0B0B0B] p-8 text-center font-code text-xs text-white/40">
              No hay solicitudes de distribuidores B2B.
            </div>
          ) : (
            distributors.map((d) => (
              <div key={d.id} className="border border-white/10 bg-[#0B0B0B] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-code text-xs text-white font-bold">
                      {d.company_name || 'Empresa no especificada'}{' '}
                      <span className="text-[#C8B89A] font-normal">({d.email})</span>
                    </p>
                    <p className="font-code text-[10px] text-white/40">
                      {d.phone ? `Tel: ${d.phone} · ` : ''}
                      {new Date(d.created_at).toLocaleString('es-ES')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={d.status}
                      onChange={(e) =>
                        handleUpdateSupportStatus('distributor', d.id, e.target.value)
                      }
                      className="bg-[#050505] border border-white/15 px-2.5 py-1.5 font-code text-[10px] uppercase text-white"
                    >
                      <option value="pending">Pendiente</option>
                      <option value="contacted">Contactado</option>
                      <option value="approved">Aprobado</option>
                      <option value="rejected">Descartado</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onComposeEmail({
                          recipient: d.email,
                          subject: 'Distribución Oficial STENCIL2 — Información B2B',
                          eyebrow: 'B2B · DISTRIBUIDORES OFICIALES',
                          title: `Hola ${d.company_name || ''}`.trim() || 'Distribución STENCIL2',
                          bodyText: `Hola,\n\nHemos recibido vuestra solicitud para ser **Distribuidor Oficial de STENCIL2**.\n\nEstaremos encantados de compartiros nuestro catálogo mayorista, condiciones y márgenes.\n\nUn saludo,\nEquipo STENCIL2`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 bg-[#F5F2EB] text-[#080808] hover:bg-white px-3 py-1.5 font-code text-[10px] font-bold uppercase tracking-wider"
                    >
                      <Mail size={11} /> Responder B2B
                    </button>
                  </div>
                </div>
                {d.notes && (
                  <p className="font-code text-xs text-white/80 whitespace-pre-wrap border-l-2 border-[#C8B89A]/50 pl-3.5 py-1">
                    {d.notes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
