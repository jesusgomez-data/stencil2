import { NextResponse } from 'next/server'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'
import type { DbProductUpdate } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ products: [], configured: false })
  }

  try {
    const { data, error } = await supabaseServer
      .from('products')
      .select('*')
      .order('code', { ascending: true })

    if (error) {
      console.error('[Admin Products GET]:', error.message)
      return NextResponse.json({ error: 'Error cargando catálogo.' }, { status: 500 })
    }

    return NextResponse.json({ products: data || [], configured: true })
  } catch (err) {
    console.error('[Admin Products GET] Excepción:', err)
    return NextResponse.json({ error: 'Error inesperado cargando catálogo.' }, { status: 500 })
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
    return NextResponse.json({ error: 'ID de producto requerido.' }, { status: 400 })
  }

  const updatePayload: DbProductUpdate = {}

  if (body.stock !== undefined) {
    const stock = Number(body.stock)
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
      return NextResponse.json({ error: 'Stock inválido.' }, { status: 400 })
    }
    updatePayload.stock = stock
  }

  if (body.price !== undefined) {
    const price = Number(body.price)
    if (!Number.isFinite(price) || price < 0 || price > 10000) {
      return NextResponse.json({ error: 'Precio inválido.' }, { status: 400 })
    }
    updatePayload.price = Number(price.toFixed(2))
  }

  if (body.is_active !== undefined) {
    updatePayload.is_active = Boolean(body.is_active)
  }

  if (body.is_featured !== undefined) {
    updatePayload.is_featured = Boolean(body.is_featured)
  }

  if (Object.keys(updatePayload).length === 0) {
    return NextResponse.json({ error: 'No hay cambios para guardar.' }, { status: 400 })
  }

  try {
    const { data, error } = await supabaseServer
      .from('products')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single()

    if (error) {
      console.error('[Admin Products PATCH]:', error.message)
      return NextResponse.json({ error: 'No se pudo actualizar el producto.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, product: data })
  } catch (err) {
    console.error('[Admin Products PATCH] Excepción:', err)
    return NextResponse.json({ error: 'Error inesperado actualizando producto.' }, { status: 500 })
  }
}
