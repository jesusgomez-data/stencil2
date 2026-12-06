import { NextResponse } from 'next/server'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({ messages: [], distributors: [], configured: false })
  }

  try {
    const [messagesRes, distributorsRes] = await Promise.all([
      supabaseServer
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
      supabaseServer
        .from('distributor_leads')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
    ])

    return NextResponse.json({
      messages: messagesRes.data || [],
      distributors: distributorsRes.data || [],
      configured: true,
    })
  } catch (err) {
    console.error('[Admin Support GET]:', err)
    return NextResponse.json({ error: 'Error cargando soporte y leads.' }, { status: 500 })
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

  const type = body.type === 'distributor' ? 'distributor' : 'contact'
  const id = typeof body.id === 'string' ? body.id.trim() : ''
  const status = typeof body.status === 'string' ? body.status.trim() : ''

  if (!id || !status) {
    return NextResponse.json({ error: 'ID y estado son obligatorios.' }, { status: 400 })
  }

  try {
    if (type === 'distributor') {
      if (!['pending', 'contacted', 'approved', 'rejected'].includes(status)) {
        return NextResponse.json({ error: 'Estado de distribuidor no válido.' }, { status: 400 })
      }
      const { data, error } = await supabaseServer
        .from('distributor_leads')
        .update({ status: status as 'pending' | 'contacted' | 'approved' | 'rejected' })
        .eq('id', id)
        .select('*')
        .single()

      if (error) {
        return NextResponse.json({ error: 'No se pudo actualizar la solicitud.' }, { status: 500 })
      }
      return NextResponse.json({ ok: true, item: data })
    }

    if (!['new', 'in_progress', 'resolved', 'archived'].includes(status)) {
      return NextResponse.json({ error: 'Estado de mensaje no válido.' }, { status: 400 })
    }

    const { data, error } = await supabaseServer
      .from('contact_messages')
      .update({ status: status as 'new' | 'in_progress' | 'resolved' | 'archived' })
      .eq('id', id)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ error: 'No se pudo actualizar el mensaje.' }, { status: 500 })
    }
    return NextResponse.json({ ok: true, item: data })
  } catch (err) {
    console.error('[Admin Support PATCH]:', err)
    return NextResponse.json({ error: 'Error inesperado.' }, { status: 500 })
  }
}
