import { NextResponse } from 'next/server'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'
import { sendOrderShippingUpdateEmail } from '@/lib/email'
import type { DbOrder, DbOrderUpdate, OrderStatus } from '@/types/database'

export const dynamic = 'force-dynamic'

const VALID_STATUSES = new Set<OrderStatus>([
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
])

export async function GET(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ orders: [], configured: false })
  }

  const { searchParams } = new URL(req.url)
  const statusFilter = searchParams.get('status')?.trim()
  const q = searchParams.get('q')?.trim().toLowerCase()

  try {
    let query = supabaseServer
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300)

    if (statusFilter && statusFilter !== 'all' && VALID_STATUSES.has(statusFilter as OrderStatus)) {
      query = query.eq('status', statusFilter as OrderStatus)
    }

    const { data, error } = await query
    if (error) {
      console.error('[Admin Orders GET]:', error.message)
      return NextResponse.json({ error: 'Error al consultar los pedidos.' }, { status: 500 })
    }

    let orders = (data || []) as DbOrder[]
    if (q) {
      orders = orders.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.customer_email.toLowerCase().includes(q) ||
          (o.customer_name || '').toLowerCase().includes(q) ||
          (o.tracking_number || '').toLowerCase().includes(q) ||
          (o.carrier || '').toLowerCase().includes(q)
      )
    }

    return NextResponse.json({ orders, configured: true })
  } catch (err) {
    console.error('[Admin Orders GET] Excepción:', err)
    return NextResponse.json({ error: 'Error inesperado al cargar pedidos.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ error: 'Supabase no está configurado.' }, { status: 503 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Cuerpo JSON inválido.' }, { status: 400 })
  }

  const id = typeof body.id === 'string' ? body.id.trim() : ''
  if (!id) {
    return NextResponse.json({ error: 'ID de pedido requerido.' }, { status: 400 })
  }

  const status = typeof body.status === 'string' ? (body.status.trim() as OrderStatus) : undefined
  if (status && !VALID_STATUSES.has(status)) {
    return NextResponse.json({ error: 'Estado de pedido no válido.' }, { status: 400 })
  }

  const trackingNumber =
    typeof body.tracking_number === 'string' ? body.tracking_number.trim() || null : undefined
  const carrier = typeof body.carrier === 'string' ? body.carrier.trim() || null : undefined
  const trackingUrl =
    typeof body.tracking_url === 'string' ? body.tracking_url.trim() || null : undefined
  const notes = typeof body.notes === 'string' ? body.notes.trim() || null : undefined
  const notifyCustomer = Boolean(body.notifyCustomer)
  const customMessage =
    typeof body.customMessage === 'string' ? body.customMessage.trim() : undefined

  const baseUpdate: DbOrderUpdate = {}
  if (status !== undefined) baseUpdate.status = status
  if (trackingNumber !== undefined) baseUpdate.tracking_number = trackingNumber
  if (notes !== undefined) baseUpdate.notes = notes

  const extendedUpdate: DbOrderUpdate = { ...baseUpdate }
  if (carrier !== undefined) extendedUpdate.carrier = carrier
  if (trackingUrl !== undefined) extendedUpdate.tracking_url = trackingUrl
  if (status === 'shipped') extendedUpdate.shipped_at = new Date().toISOString()
  if (status === 'delivered') extendedUpdate.delivered_at = new Date().toISOString()

  try {
    let updatedOrder: DbOrder | null = null

    const { data, error } = await supabaseServer
      .from('orders')
      .update(extendedUpdate)
      .eq('id', id)
      .select('*')
      .single()

    if (error) {
      // Fallback si la migración 003 aún no ha añadido carrier/tracking_url/shipped_at/delivered_at
      if (error.message.includes('column') || error.code === '42703') {
        const retry = await supabaseServer
          .from('orders')
          .update(baseUpdate)
          .eq('id', id)
          .select('*')
          .single()

        if (retry.error) {
          return NextResponse.json({ error: 'No se pudo actualizar el pedido.' }, { status: 500 })
        }
        updatedOrder = {
          ...(retry.data as DbOrder),
          carrier: carrier ?? null,
          tracking_url: trackingUrl ?? null,
        }
      } else {
        console.error('[Admin Orders PATCH]:', error.message)
        return NextResponse.json({ error: 'No se pudo actualizar el pedido.' }, { status: 500 })
      }
    } else {
      updatedOrder = data as DbOrder
    }

    let emailResult: { ok: boolean; error?: string; id?: string } | null = null
    if (notifyCustomer && updatedOrder) {
      emailResult = await sendOrderShippingUpdateEmail({
        order: updatedOrder,
        customMessage,
      })

      await supabaseServer
        .from('admin_email_logs')
        .insert({
          subject: `Actualización de pedido #${updatedOrder.order_number} (${updatedOrder.status})`,
          eyebrow: 'SEGUIMIENTO DE ENVÍO',
          title: `Pedido #${updatedOrder.order_number} — ${updatedOrder.status}`,
          body_text:
            customMessage ||
            `Estado actualizado a ${updatedOrder.status}. Tracking: ${updatedOrder.tracking_number || 'N/A'}`,
          audience: 'order_update',
          recipients: [updatedOrder.customer_email],
          recipient_count: 1,
          sent_count: emailResult.ok ? 1 : 0,
          failed_count: emailResult.ok ? 0 : 1,
          status: emailResult.ok ? 'sent' : 'failed',
          resend_ids: emailResult.id ? [emailResult.id] : [],
          related_order_number: updatedOrder.order_number,
          sent_by: session.email,
        })
        .then(() => {})
    }

    return NextResponse.json({
      ok: true,
      order: updatedOrder,
      emailResult,
    })
  } catch (err) {
    console.error('[Admin Orders PATCH] Excepción:', err)
    return NextResponse.json({ error: 'Error inesperado actualizando pedido.' }, { status: 500 })
  }
}
