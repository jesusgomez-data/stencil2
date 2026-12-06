import { NextResponse } from 'next/server'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'
import {
  renderCustomBrandedEmail,
  sendCustomBrandedEmail,
  type CustomBrandedEmailInput,
} from '@/lib/email'
import { isValidEmail, normalizeEmail } from '@/lib/security'
import type { AdminEmailAudience } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  if (!supabaseServer) {
    return NextResponse.json({
      logs: [],
      audiences: { newsletterCount: 0, customersCount: 0 },
      logsTableReady: false,
    })
  }

  try {
    const [logsRes, newsletterRes, profilesRes] = await Promise.all([
      supabaseServer
        .from('admin_email_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      supabaseServer
        .from('newsletter_subscribers')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true),
      supabaseServer.from('profiles').select('id', { count: 'exact', head: true }),
    ])

    return NextResponse.json({
      logs: logsRes.error ? [] : logsRes.data || [],
      logsTableReady: !logsRes.error,
      audiences: {
        newsletterCount: newsletterRes.count || 0,
        customersCount: profilesRes.count || 0,
      },
    })
  } catch (err) {
    console.error('[Admin Emails GET]:', err)
    return NextResponse.json({ error: 'Error cargando historial de correos.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 })
  }

  const action = typeof body.action === 'string' ? body.action : 'send'
  const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
  const eyebrow = typeof body.eyebrow === 'string' ? body.eyebrow.trim() : ''
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const preheader = typeof body.preheader === 'string' ? body.preheader.trim() : ''
  const bodyText = typeof body.bodyText === 'string' ? body.bodyText : ''
  const promoCode = typeof body.promoCode === 'string' ? body.promoCode.trim() : null
  const ctaLabel = typeof body.ctaLabel === 'string' ? body.ctaLabel.trim() : null
  const ctaUrl = typeof body.ctaUrl === 'string' ? body.ctaUrl.trim() : null
  const includeUnsubscribe = Boolean(body.includeUnsubscribe)
  const audience = (typeof body.audience === 'string' ? body.audience : 'single') as AdminEmailAudience
  const relatedOrderNumber =
    typeof body.relatedOrderNumber === 'string' ? body.relatedOrderNumber.trim() || null : null

  const emailInput: CustomBrandedEmailInput = {
    subject: subject || 'Comunicado STENCIL2',
    preheader,
    eyebrow: eyebrow || 'COMUNIDAD STENCIL2',
    title: title || subject || 'STENCIL2',
    bodyText: bodyText || 'Escribe aquí el contenido de tu mensaje...',
    promoCode,
    ctaLabel,
    ctaUrl,
    includeUnsubscribe,
  }

  // Modo vista previa en vivo (no envía nada)
  if (action === 'preview') {
    const rendered = renderCustomBrandedEmail({
      ...emailInput,
      recipientEmailForUnsubscribe: 'cliente@ejemplo.com',
    })
    return NextResponse.json({
      html: rendered.html,
      text: rendered.text,
    })
  }

  if (!subject || !title || !bodyText.trim()) {
    return NextResponse.json(
      { error: 'Asunto, título y cuerpo del mensaje son obligatorios.' },
      { status: 400 }
    )
  }

  let recipientList: string[] = []

  if (action === 'test') {
    recipientList = [session.email]
  } else if (audience === 'newsletter') {
    if (!supabaseServer) {
      return NextResponse.json({ error: 'Supabase no configurado.' }, { status: 503 })
    }
    const { data, error } = await supabaseServer
      .from('newsletter_subscribers')
      .select('email')
      .eq('is_active', true)
      .limit(500)
    if (error) {
      return NextResponse.json({ error: 'No se pudieron obtener suscriptores.' }, { status: 500 })
    }
    recipientList = Array.from(
      new Set((data || []).map((r) => normalizeEmail(r.email)).filter((e) => isValidEmail(e)))
    )
  } else if (audience === 'all_customers') {
    if (!supabaseServer) {
      return NextResponse.json({ error: 'Supabase no configurado.' }, { status: 503 })
    }
    const { data, error } = await supabaseServer.from('profiles').select('email').limit(500)
    if (error) {
      return NextResponse.json({ error: 'No se pudieron obtener los clientes.' }, { status: 500 })
    }
    recipientList = Array.from(
      new Set((data || []).map((r) => normalizeEmail(r.email)).filter((e) => isValidEmail(e)))
    )
  } else {
    const rawRecipients = typeof body.recipients === 'string' ? body.recipients : ''
    const parsed = rawRecipients
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)

    const invalid = parsed.filter((e) => !isValidEmail(e))
    if (invalid.length > 0) {
      return NextResponse.json(
        { error: `Correo(s) con formato inválido: ${invalid.slice(0, 3).join(', ')}` },
        { status: 400 }
      )
    }
    recipientList = Array.from(new Set(parsed.map(normalizeEmail)))
  }

  if (recipientList.length === 0) {
    return NextResponse.json(
      { error: 'No hay destinatarios válidos para este envío.' },
      { status: 400 }
    )
  }

  // Envío secuencial controlado (evita límites de concurrencia de Resend)
  let sentCount = 0
  let failedCount = 0
  const resendIds: string[] = []
  const errors: string[] = []
  const batchStamp = Date.now()

  const effectiveInput: CustomBrandedEmailInput = {
    ...emailInput,
    subject: action === 'test' ? `[PRUEBA] ${emailInput.subject}` : emailInput.subject,
    includeUnsubscribe:
      includeUnsubscribe || audience === 'newsletter' || audience === 'all_customers',
  }

  for (const recipient of recipientList) {
    const res = await sendCustomBrandedEmail({
      to: recipient,
      input: effectiveInput,
      idempotencyKey: `admin-${action}-${batchStamp}-${recipient}`,
    })
    if (res.ok) {
      sentCount++
      if (res.id) resendIds.push(res.id)
    } else {
      failedCount++
      errors.push(`${recipient}: ${res.error || 'error desconocido'}`)
    }
  }

  const finalStatus =
    sentCount === recipientList.length ? 'sent' : sentCount > 0 ? 'partial' : 'failed'

  if (supabaseServer && action !== 'test') {
    await supabaseServer
      .from('admin_email_logs')
      .insert({
        subject,
        eyebrow: eyebrow || null,
        title,
        body_text: bodyText,
        cta_label: ctaLabel,
        cta_url: ctaUrl,
        promo_code: promoCode,
        audience,
        recipients: recipientList.slice(0, 100),
        recipient_count: recipientList.length,
        sent_count: sentCount,
        failed_count: failedCount,
        status: finalStatus,
        resend_ids: resendIds.slice(0, 50),
        related_order_number: relatedOrderNumber,
        sent_by: session.email,
      })
      .then(() => {})
  }

  return NextResponse.json({
    ok: sentCount > 0,
    isTest: action === 'test',
    totalRecipients: recipientList.length,
    sentCount,
    failedCount,
    status: finalStatus,
    errors: errors.slice(0, 5),
  })
}
