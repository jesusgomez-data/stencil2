import { NextResponse } from 'next/server'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'
import { sendAdminReportEmail, type AdminReportSummary } from '@/lib/email'
import type { DbOrder, OrderItemJson } from '@/types/database'

export const dynamic = 'force-dynamic'

const CONFIRMED_STATUSES = new Set(['paid', 'processing', 'shipped', 'delivered'])

function parsePeriod(rawDays: string | null): { days: number | null; label: string } {
  if (rawDays === '7') return { days: 7, label: 'Últimos 7 días' }
  if (rawDays === '90') return { days: 90, label: 'Últimos 90 días' }
  if (rawDays === 'all') return { days: null, label: 'Histórico completo' }
  return { days: 30, label: 'Últimos 30 días' }
}

async function computeOverview(days: number | null, periodLabel: string) {
  if (!supabaseServer) {
    return {
      configured: false,
      periodLabel,
      kpis: {
        totalRevenue: 0,
        paidOrdersCount: 0,
        totalOrdersCount: 0,
        avgOrderValue: 0,
        pendingShipmentCount: 0,
        shippedCount: 0,
        deliveredCount: 0,
        totalCustomers: 0,
        activeNewsletterCount: 0,
        unreadContactsCount: 0,
        pendingDistributorsCount: 0,
        lowStockCount: 0,
      },
      statusBreakdown: {} as Record<string, number>,
      dailySeries: [] as Array<{ date: string; label: string; revenue: number; orders: number }>,
      topProducts: [] as Array<{ name: string; code: string; qty: number; revenue: number }>,
      lowStockProducts: [] as Array<{ id: string; code: string; name: string; stock: number }>,
      recentOrders: [] as DbOrder[],
    }
  }

  const cutoffDate = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null

  const [ordersRes, profilesRes, newsletterRes, contactsRes, distributorsRes, productsRes] =
    await Promise.all([
      supabaseServer.from('orders').select('*').order('created_at', { ascending: false }),
      supabaseServer.from('profiles').select('id', { count: 'exact', head: true }),
      supabaseServer
        .from('newsletter_subscribers')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true),
      supabaseServer
        .from('contact_messages')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new'),
      supabaseServer
        .from('distributor_leads')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
      supabaseServer
        .from('products')
        .select('id, code, name, stock, is_active')
        .eq('is_active', true)
        .order('stock', { ascending: true }),
    ])

  const allOrders = (ordersRes.data || []) as DbOrder[]
  const periodOrders = cutoffDate
    ? allOrders.filter((o) => new Date(o.created_at) >= cutoffDate)
    : allOrders

  const statusBreakdown: Record<string, number> = {
    pending: 0,
    paid: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    refunded: 0,
  }

  let totalRevenue = 0
  let paidOrdersCount = 0
  let pendingShipmentCount = 0
  let shippedCount = 0
  let deliveredCount = 0

  const productStats = new Map<string, { name: string; code: string; qty: number; revenue: number }>()
  const dailyMap = new Map<string, { revenue: number; orders: number }>()

  const chartDays = days && days <= 30 ? days : 14
  for (let i = chartDays - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
    const key = d.toISOString().slice(0, 10)
    dailyMap.set(key, { revenue: 0, orders: 0 })
  }

  for (const order of periodOrders) {
    statusBreakdown[order.status] = (statusBreakdown[order.status] || 0) + 1

    if (order.status === 'paid' || order.status === 'processing') {
      pendingShipmentCount++
    }
    if (order.status === 'shipped') shippedCount++
    if (order.status === 'delivered') deliveredCount++

    if (CONFIRMED_STATUSES.has(order.status)) {
      const amount = Number(order.total) || 0
      totalRevenue += amount
      paidOrdersCount++

      const dayKey = new Date(order.created_at).toISOString().slice(0, 10)
      if (dailyMap.has(dayKey)) {
        const entry = dailyMap.get(dayKey)!
        entry.revenue = Number((entry.revenue + amount).toFixed(2))
        entry.orders += 1
      }

      const items = Array.isArray(order.items) ? (order.items as OrderItemJson[]) : []
      for (const item of items) {
        const key = item.code || item.slug || item.name
        const qty = Math.max(1, Number(item.quantity) || 1)
        const lineRev = (Number(item.price) || 0) * qty
        const prev = productStats.get(key) || {
          name: item.name || 'Gafas STENCIL2',
          code: item.code || '',
          qty: 0,
          revenue: 0,
        }
        prev.qty += qty
        prev.revenue = Number((prev.revenue + lineRev).toFixed(2))
        productStats.set(key, prev)
      }
    }
  }

  const dailySeries = Array.from(dailyMap.entries()).map(([date, stats]) => ({
    date,
    label: date.slice(5).replace('-', '/'),
    revenue: stats.revenue,
    orders: stats.orders,
  }))

  const topProducts = Array.from(productStats.values())
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 6)

  const lowStockProducts = (productsRes.data || [])
    .filter((p) => Number(p.stock) < 10)
    .map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      stock: Number(p.stock),
    }))

  const avgOrderValue =
    paidOrdersCount > 0 ? Number((totalRevenue / paidOrdersCount).toFixed(2)) : 0

  return {
    configured: true,
    periodLabel,
    kpis: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      paidOrdersCount,
      totalOrdersCount: periodOrders.length,
      avgOrderValue,
      pendingShipmentCount,
      shippedCount,
      deliveredCount,
      totalCustomers: profilesRes.count || 0,
      activeNewsletterCount: newsletterRes.count || 0,
      unreadContactsCount: contactsRes.count || 0,
      pendingDistributorsCount: distributorsRes.count || 0,
      lowStockCount: lowStockProducts.length,
    },
    statusBreakdown,
    dailySeries,
    topProducts,
    lowStockProducts,
    recentOrders: allOrders.slice(0, 8),
  }
}

export async function GET(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  const { searchParams } = new URL(req.url)
  const { days, label } = parsePeriod(searchParams.get('days'))

  try {
    const data = await computeOverview(days, label)
    return NextResponse.json(data)
  } catch (err) {
    console.error('[Admin Overview GET]:', err)
    return NextResponse.json({ error: 'Error cargando métricas del panel.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  let body: Record<string, unknown> = {}
  try {
    body = await req.json()
  } catch {
    // opcional
  }

  const rawDays = typeof body.days === 'string' ? body.days : '30'
  const to = typeof body.to === 'string' && body.to.trim() ? body.to.trim() : session.email
  const { days, label } = parsePeriod(rawDays)

  try {
    const overview = await computeOverview(days, label)
    const report: AdminReportSummary = {
      periodLabel: label,
      totalRevenue: overview.kpis.totalRevenue,
      paidOrdersCount: overview.kpis.paidOrdersCount,
      avgOrderValue: overview.kpis.avgOrderValue,
      pendingShipmentCount: overview.kpis.pendingShipmentCount,
      shippedCount: overview.kpis.shippedCount,
      deliveredCount: overview.kpis.deliveredCount,
      totalCustomers: overview.kpis.totalCustomers,
      activeNewsletterCount: overview.kpis.activeNewsletterCount,
      unreadContactsCount: overview.kpis.unreadContactsCount,
      pendingDistributorsCount: overview.kpis.pendingDistributorsCount,
      lowStockProducts: overview.lowStockProducts,
      topProducts: overview.topProducts,
    }

    const emailRes = await sendAdminReportEmail({ to, report })

    if (supabaseServer) {
      await supabaseServer
        .from('admin_email_logs')
        .insert({
          subject: `[REPORTE STENCIL2] ${label}`,
          eyebrow: 'REPORTE DE TIENDA · STENCIL2',
          title: `Resumen de ventas (${label})`,
          body_text: `Ingresos: ${report.totalRevenue.toFixed(2)} € | Pedidos: ${report.paidOrdersCount} | Pendientes envío: ${report.pendingShipmentCount}`,
          audience: 'report',
          recipients: [to],
          recipient_count: 1,
          sent_count: emailRes.ok ? 1 : 0,
          failed_count: emailRes.ok ? 0 : 1,
          status: emailRes.ok ? 'sent' : 'failed',
          resend_ids: emailRes.id ? [emailRes.id] : [],
          sent_by: session.email,
        })
        .then(() => {})
    }

    if (!emailRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: emailRes.error || 'No se pudo enviar el reporte por correo.',
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true, id: emailRes.id, to })
  } catch (err) {
    console.error('[Admin Overview POST report]:', err)
    return NextResponse.json({ error: 'Error enviando reporte.' }, { status: 500 })
  }
}
