import { NextResponse } from 'next/server'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ customers: [], subscribers: [], configured: false })
  }

  try {
    const [profilesRes, ordersRes, subscribersRes] = await Promise.all([
      supabaseServer
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500),
      supabaseServer.from('orders').select('customer_email, total, status, created_at'),
      supabaseServer
        .from('newsletter_subscribers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500),
    ])

    const orderAgg = new Map<
      string,
      { orderCount: number; totalSpent: number; lastOrderAt: string | null }
    >()

    for (const o of ordersRes.data || []) {
      const email = (o.customer_email || '').trim().toLowerCase()
      if (!email) continue
      const prev = orderAgg.get(email) || { orderCount: 0, totalSpent: 0, lastOrderAt: null }
      if (['paid', 'processing', 'shipped', 'delivered'].includes(o.status)) {
        prev.orderCount += 1
        prev.totalSpent = Number((prev.totalSpent + (Number(o.total) || 0)).toFixed(2))
      }
      if (!prev.lastOrderAt || o.created_at > prev.lastOrderAt) {
        prev.lastOrderAt = o.created_at
      }
      orderAgg.set(email, prev)
    }

    const customers = (profilesRes.data || []).map((p) => {
      const stats = orderAgg.get(p.email.trim().toLowerCase()) || {
        orderCount: 0,
        totalSpent: 0,
        lastOrderAt: null,
      }
      return {
        ...p,
        orderCount: stats.orderCount,
        totalSpent: stats.totalSpent,
        lastOrderAt: stats.lastOrderAt,
      }
    })

    return NextResponse.json({
      customers,
      subscribers: subscribersRes.data || [],
      configured: true,
    })
  } catch (err) {
    console.error('[Admin Customers GET]:', err)
    return NextResponse.json({ error: 'Error cargando clientes y suscriptores.' }, { status: 500 })
  }
}
