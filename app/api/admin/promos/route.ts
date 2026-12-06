import { NextResponse } from 'next/server'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'
import type { DbPromoCodeUpdate } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ promos: [], configured: false })
  }

  try {
    const { data, error } = await supabaseServer
      .from('promo_codes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: 'Error cargando cupones.' }, { status: 500 })
    }

    return NextResponse.json({ promos: data || [], configured: true })
  } catch (err) {
    console.error('[Admin Promos GET]:', err)
    return NextResponse.json({ error: 'Error inesperado.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ error: 'Supabase no configurado.' }, { status: 503 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 })
  }

  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : ''
  if (!code || !/^[A-Z0-9_-]{3,40}$/.test(code)) {
    return NextResponse.json(
      { error: 'Código inválido. Usa letras, números o guiones (ej. S2-VERANO15).' },
      { status: 400 }
    )
  }

  const discountType =
    typeof body.discount_type === 'string' ? body.discount_type : 'percent'
  if (!['percent', 'fixed', 'free_shipping', 'fixed_total'].includes(discountType)) {
    return NextResponse.json({ error: 'Tipo de descuento inválido.' }, { status: 400 })
  }

  const discountValue = Number(body.discount_value ?? 0)
  const minOrderAmount = Number(body.min_order_amount ?? 0)
  const maxUses =
    body.max_uses === null || body.max_uses === '' || body.max_uses === undefined
      ? null
      : Number(body.max_uses)
  const description = typeof body.description === 'string' ? body.description.trim() || null : null
  const freeShipping = Boolean(body.free_shipping) || discountType === 'free_shipping'
  const expiresAt =
    typeof body.expires_at === 'string' && body.expires_at.trim()
      ? new Date(body.expires_at).toISOString()
      : null

  try {
    const { data, error } = await supabaseServer
      .from('promo_codes')
      .insert({
        code,
        description,
        discount_type: discountType as 'percent' | 'fixed' | 'free_shipping' | 'fixed_total',
        discount_value: Number.isFinite(discountValue) ? discountValue : 0,
        min_order_amount: Number.isFinite(minOrderAmount) ? minOrderAmount : 0,
        free_shipping: freeShipping,
        max_uses: maxUses && Number.isInteger(maxUses) && maxUses > 0 ? maxUses : null,
        expires_at: expiresAt,
        is_active: true,
      })
      .select('*')
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: `El cupón ${code} ya existe.` }, { status: 409 })
      }
      return NextResponse.json({ error: 'No se pudo crear el cupón.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, promo: data })
  } catch (err) {
    console.error('[Admin Promos POST]:', err)
    return NextResponse.json({ error: 'Error inesperado creando cupón.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ error: 'Supabase no configurado.' }, { status: 503 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 })
  }

  const id = typeof body.id === 'string' ? body.id.trim() : ''
  if (!id) {
    return NextResponse.json({ error: 'ID de cupón requerido.' }, { status: 400 })
  }

  const updatePayload: DbPromoCodeUpdate = {}
  if (body.is_active !== undefined) updatePayload.is_active = Boolean(body.is_active)

  try {
    const { data, error } = await supabaseServer
      .from('promo_codes')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ error: 'No se pudo actualizar el cupón.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, promo: data })
  } catch (err) {
    console.error('[Admin Promos PATCH]:', err)
    return NextResponse.json({ error: 'Error inesperado.' }, { status: 500 })
  }
}
