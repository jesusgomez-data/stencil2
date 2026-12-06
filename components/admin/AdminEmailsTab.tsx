'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Send,
  Eye,
  Monitor,
  Smartphone,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  History,
  FlaskConical,
} from 'lucide-react'
import type { AdminEmailAudience, DbAdminEmailLog } from '@/types/database'
import type { QuickComposePayload } from './AdminOrdersTab'

interface EmailTemplatePreset {
  id: string
  label: string
  subject: string
  eyebrow: string
  title: string
  preheader: string
  bodyText: string
  promoCode: string
  ctaLabel: string
  ctaUrl: string
  includeUnsubscribe: boolean
}

const EMAIL_PRESETS: EmailTemplatePreset[] = [
  {
    id: 'drop',
    label: 'Nuevo Drop',
    subject: 'Nuevo Drop STENCIL2 — Ya disponible',
    eyebrow: 'NUEVA COLECCIÓN · EDICIÓN LIMITADA',
    title: 'Ya está aquí el nuevo drop de STENCIL2',
    preheader: 'Descubre las nuevas siluetas urbanas con protección UV400 desde 29 €.',
    bodyText:
      'Hola,\n\nAcabamos de lanzar nuestras nuevas monturas de temporada. Diseño streetwear, **protección UV400** y envío rápido en 24-48h en toda España.\n\n- Monturas ligeras de alta resistencia\n- Envío gratuito a partir de 50 €\n- Devoluciones gratuitas durante 14 días\n\nLas unidades de este lanzamiento son limitadas.',
    promoCode: '',
    ctaLabel: 'VER NUEVA COLECCIÓN',
    ctaUrl: '/tienda',
    includeUnsubscribe: true,
  },
  {
    id: 'promo',
    label: 'Oferta con Cupón',
    subject: 'Código exclusivo para ti — STENCIL2',
    eyebrow: 'OFERTA EXCLUSIVA · CLUB STENCIL2',
    title: 'Un descuento especial en tus próximas gafas',
    preheader: 'Usa tu código exclusivo en el carrito antes de que caduque.',
    bodyText:
      'Hola,\n\nPor formar parte de la comunidad **STENCIL2**, queremos darte acceso a un descuento exclusivo en toda la tienda.\n\nIntroduce el código que verás abajo directamente en tu carrito antes de completar el pedido.',
    promoCode: 'S2-WELCOME10',
    ctaLabel: 'IR A LA TIENDA',
    ctaUrl: '/tienda',
    includeUnsubscribe: true,
  },
  {
    id: 'support',
    label: 'Atención al Cliente',
    subject: 'Respuesta de STENCIL2',
    eyebrow: 'ATENCIÓN AL CLIENTE',
    title: 'Gracias por escribirnos',
    preheader: 'Respuesta del equipo de soporte de STENCIL2.',
    bodyText:
      'Hola,\n\nGracias por ponerte en contacto con **STENCIL2**. Hemos revisado tu consulta y te confirmamos lo siguiente:\n\n[Escribe aquí tu respuesta personalizada]\n\nSi necesitas cualquier otra cosa, puedes responder directamente a este correo.',
    promoCode: '',
    ctaLabel: 'VISITAR STENCIL2',
    ctaUrl: '/tienda',
    includeUnsubscribe: false,
  },
  {
    id: 'shipping',
    label: 'Aviso de Envío',
    subject: 'Información sobre tu envío — STENCIL2',
    eyebrow: 'LOGÍSTICA Y ENVÍOS',
    title: 'Actualización de tu envío',
    preheader: 'Información importante sobre la entrega de tu pedido STENCIL2.',
    bodyText:
      'Hola,\n\nTe escribimos para informarte sobre el estado de tu envío de **STENCIL2**.\n\n- Nº de pedido: #S2-XXXX\n- Transportista: Correos Express\n- Código de seguimiento: [añadir código]\n\nGracias por tu confianza.',
    promoCode: '',
    ctaLabel: 'VER MIS PEDIDOS',
    ctaUrl: '/cuenta/pedidos',
    includeUnsubscribe: false,
  },
]

interface AdminEmailsTabProps {
  adminEmail: string
  refreshKey: number
  prefill: QuickComposePayload | null
  onPrefillConsumed: () => void
}

export default function AdminEmailsTab({
  adminEmail,
  refreshKey,
  prefill,
  onPrefillConsumed,
}: AdminEmailsTabProps) {
  const [audience, setAudience] = useState<AdminEmailAudience>('single')
  const [recipients, setRecipients] = useState('')
  const [subject, setSubject] = useState(EMAIL_PRESETS[0].subject)
  const [eyebrow, setEyebrow] = useState(EMAIL_PRESETS[0].eyebrow)
  const [title, setTitle] = useState(EMAIL_PRESETS[0].title)
  const [preheader, setPreheader] = useState(EMAIL_PRESETS[0].preheader)
  const [bodyText, setBodyText] = useState(EMAIL_PRESETS[0].bodyText)
  const [promoCode, setPromoCode] = useState(EMAIL_PRESETS[0].promoCode)
  const [ctaLabel, setCtaLabel] = useState(EMAIL_PRESETS[0].ctaLabel)
  const [ctaUrl, setCtaUrl] = useState(EMAIL_PRESETS[0].ctaUrl)
  const [includeUnsubscribe, setIncludeUnsubscribe] = useState(true)
  const [relatedOrderNumber, setRelatedOrderNumber] = useState<string | null>(null)

  const [previewHtml, setPreviewHtml] = useState('')
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop')
  const [previewLoading, setPreviewLoading] = useState(false)

  const [sending, setSending] = useState(false)
  const [testing, setTesting] = useState(false)
  const [resultMsg, setResultMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const [logs, setLogs] = useState<DbAdminEmailLog[]>([])
  const [audiences, setAudiences] = useState({ newsletterCount: 0, customersCount: 0 })
  const [logsReady, setLogsReady] = useState(true)

  // Aplicar prefill cuando viene desde Pedidos, Clientes o Soporte
  useEffect(() => {
    if (!prefill) return
    setAudience('single')
    setRecipients(prefill.recipient)
    if (prefill.subject) setSubject(prefill.subject)
    if (prefill.eyebrow) setEyebrow(prefill.eyebrow)
    if (prefill.title) setTitle(prefill.title)
    if (prefill.bodyText) setBodyText(prefill.bodyText)
    setPromoCode('')
    setCtaLabel('VER TIENDA')
    setCtaUrl('/tienda')
    setIncludeUnsubscribe(false)
    setRelatedOrderNumber(prefill.relatedOrderNumber || null)
    setResultMsg(null)
    onPrefillConsumed()
  }, [prefill, onPrefillConsumed])

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/emails', { cache: 'no-store' })
      const json = await res.json()
      if (res.ok) {
        setLogs(json.logs || [])
        setLogsReady(Boolean(json.logsTableReady))
        setAudiences(json.audiences || { newsletterCount: 0, customersCount: 0 })
      }
    } catch {
      // silencioso
    }
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory, refreshKey])

  // Vista previa en vivo debounced con el HTML real de lib/email.ts
  useEffect(() => {
    const timer = setTimeout(async () => {
      setPreviewLoading(true)
      try {
        const res = await fetch('/api/admin/emails', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'preview',
            subject,
            eyebrow,
            title,
            preheader,
            bodyText,
            promoCode,
            ctaLabel,
            ctaUrl,
            includeUnsubscribe:
              includeUnsubscribe || audience === 'newsletter' || audience === 'all_customers',
          }),
        })
        const json = await res.json()
        if (res.ok && json.html) {
          setPreviewHtml(json.html)
        }
      } catch {
        // silencioso
      } finally {
        setPreviewLoading(false)
      }
    }, 280)

    return () => clearTimeout(timer)
  }, [subject, eyebrow, title, preheader, bodyText, promoCode, ctaLabel, ctaUrl, includeUnsubscribe, audience])

  const applyPreset = (preset: EmailTemplatePreset) => {
    setSubject(preset.subject)
    setEyebrow(preset.eyebrow)
    setTitle(preset.title)
    setPreheader(preset.preheader)
    setBodyText(preset.bodyText)
    setPromoCode(preset.promoCode)
    setCtaLabel(preset.ctaLabel)
    setCtaUrl(preset.ctaUrl)
    setIncludeUnsubscribe(preset.includeUnsubscribe)
    setRelatedOrderNumber(null)
    setResultMsg(null)
  }

  const dispatch = async (mode: 'test' | 'send') => {
    if (mode === 'send') {
      const targetDesc =
        audience === 'newsletter'
          ? `todos los suscriptores activos del newsletter (${audiences.newsletterCount})`
          : audience === 'all_customers'
            ? `todos los clientes registrados (${audiences.customersCount})`
            : recipients || 'los destinatarios indicados'

      if (!window.confirm(`¿Confirmas el envío de este correo a ${targetDesc}?`)) {
        return
      }
    }

    if (mode === 'test') setTesting(true)
    else setSending(true)
    setResultMsg(null)

    try {
      const res = await fetch('/api/admin/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          audience,
          recipients,
          subject,
          eyebrow,
          title,
          preheader,
          bodyText,
          promoCode,
          ctaLabel,
          ctaUrl,
          includeUnsubscribe,
          relatedOrderNumber,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) {
        setResultMsg({
          type: 'err',
          text:
            json.error ||
            (json.errors?.length ? json.errors.join(' | ') : 'No se pudo completar el envío.'),
        })
      } else {
        setResultMsg({
          type: 'ok',
          text:
            mode === 'test'
              ? `Correo de prueba enviado correctamente a ${adminEmail}.`
              : `Envío completado: ${json.sentCount} de ${json.totalRecipients} entregados${
                  json.failedCount > 0 ? ` (${json.failedCount} fallidos)` : ''
                }.`,
        })
        if (mode === 'send') loadHistory()
      }
    } catch {
      setResultMsg({ type: 'err', text: 'Error de conexión al enviar correo.' })
    } finally {
      setTesting(false)
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Plantillas rápidas */}
      <div className="border border-white/10 bg-[#0B0B0B] p-4 flex flex-wrap items-center gap-2">
        <span className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase flex items-center gap-1.5 mr-2">
          <Sparkles size={12} /> Plantillas:
        </span>
        {EMAIL_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className="px-3 py-1.5 border border-white/15 hover:border-[#C8B89A] font-code text-[10px] uppercase tracking-wider text-white/75 hover:text-white transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Editor + Vista previa en vivo */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Columna izquierda: Editor */}
        <div className="border border-white/10 bg-[#0B0B0B] p-5 space-y-4">
          <div className="space-y-2">
            <label className="block font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
              Destinatarios
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'single', label: 'Individual / Lista' },
                  { id: 'newsletter', label: `Newsletter (${audiences.newsletterCount})` },
                  { id: 'all_customers', label: `Clientes (${audiences.customersCount})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAudience(opt.id)}
                  className={`px-3 py-2 border font-code text-[10px] uppercase tracking-wider transition-colors ${
                    audience === opt.id
                      ? 'bg-[#F5F2EB] text-[#080808] border-[#F5F2EB] font-bold'
                      : 'border-white/15 text-white/65 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {audience === 'single' && (
              <input
                type="text"
                value={recipients}
                onChange={(e) => setRecipients(e.target.value)}
                placeholder="cliente@correo.com (puedes separar varios con comas)"
                className="w-full bg-[#050505] border border-white/15 px-3.5 py-2.5 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block font-code text-[10px] text-white/45 uppercase">
                Asunto del correo *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white focus:outline-none focus:border-[#C8B89A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-code text-[10px] text-white/45 uppercase">
                Antetítulo (Eyebrow)
              </label>
              <input
                type="text"
                value={eyebrow}
                onChange={(e) => setEyebrow(e.target.value)}
                placeholder="COMUNIDAD STENCIL2"
                className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white focus:outline-none focus:border-[#C8B89A]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block font-code text-[10px] text-white/45 uppercase">
              Título principal del email *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white focus:outline-none focus:border-[#C8B89A]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block font-code text-[10px] text-white/45 uppercase">
                Cuerpo del mensaje *
              </label>
              <span className="font-code text-[9px] text-white/35">
                Soporta **negrita** y listas con «- »
              </span>
            </div>
            <textarea
              rows={7}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full bg-[#050505] border border-white/15 px-3 py-2.5 font-code text-xs text-white leading-relaxed focus:outline-none focus:border-[#C8B89A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block font-code text-[10px] text-white/45 uppercase">
                Cupón destacado (opc.)
              </label>
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="S2-WELCOME10"
                className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-code text-[10px] text-white/45 uppercase">
                Texto botón CTA (opc.)
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="EXPLORAR TIENDA"
                className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-code text-[10px] text-white/45 uppercase">
                URL botón CTA
              </label>
              <input
                type="text"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                placeholder="/tienda"
                className="w-full bg-[#050505] border border-white/15 px-3 py-2 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={includeUnsubscribe || audience !== 'single'}
              disabled={audience !== 'single'}
              onChange={(e) => setIncludeUnsubscribe(e.target.checked)}
              className="accent-[#C8B89A]"
            />
            <span className="font-code text-[11px] text-white/70">
              Incluir enlace de baja firmado HMAC (obligatorio en envíos masivos)
            </span>
          </label>

          {resultMsg && (
            <div
              className={`px-3.5 py-2.5 border font-code text-xs flex items-center gap-2 ${
                resultMsg.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#CC0000]/40 bg-[#CC0000]/10 text-red-300'
              }`}
            >
              {resultMsg.type === 'ok' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              {resultMsg.text}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={testing || sending}
              onClick={() => dispatch('test')}
              className="sm:w-auto px-4 py-2.5 border border-white/20 hover:border-white text-white font-code text-[11px] tracking-widest uppercase transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {testing ? <Loader2 size={13} className="animate-spin" /> : <FlaskConical size={13} />}
              Enviar prueba ({adminEmail.split('@')[0]})
            </button>

            <button
              type="button"
              disabled={sending || testing}
              onClick={() => dispatch('send')}
              className="flex-1 bg-[#F5F2EB] text-[#080808] hover:bg-white font-code text-xs font-bold tracking-[0.2em] uppercase py-2.5 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              ENVIAR CORREO STENCIL2
            </button>
          </div>
        </div>

        {/* Columna derecha: Vista previa real */}
        <div className="border border-white/10 bg-[#0B0B0B] flex flex-col">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase flex items-center gap-1.5">
              <Eye size={13} /> Vista previa real del correo
              {previewLoading && <Loader2 size={11} className="animate-spin ml-1 text-white/40" />}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`p-1.5 border ${
                  previewMode === 'desktop'
                    ? 'border-[#C8B89A] text-[#C8B89A]'
                    : 'border-white/10 text-white/40 hover:text-white'
                }`}
                title="Vista escritorio"
              >
                <Monitor size={13} />
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`p-1.5 border ${
                  previewMode === 'mobile'
                    ? 'border-[#C8B89A] text-[#C8B89A]'
                    : 'border-white/10 text-white/40 hover:text-white'
                }`}
                title="Vista móvil"
              >
                <Smartphone size={13} />
              </button>
            </div>
          </div>

          <div className="flex-1 bg-[#050505] p-3 flex justify-center overflow-auto min-h-[560px]">
            <iframe
              title="Vista previa del correo STENCIL2"
              srcDoc={previewHtml}
              sandbox=""
              className="border border-white/10 bg-[#050505] transition-all duration-200"
              style={{
                width: previewMode === 'mobile' ? '375px' : '100%',
                minHeight: '560px',
              }}
            />
          </div>
        </div>
      </div>

      {/* Historial de correos enviados */}
      <div className="border border-white/10 bg-[#0B0B0B] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bebas text-2xl tracking-wider text-white flex items-center gap-2">
            <History size={16} className="text-[#C8B89A]" /> HISTORIAL DE ENVÍOS
          </h3>
          {!logsReady && (
            <span className="font-code text-[10px] text-amber-300">
              Ejecuta la migración 003_admin_dashboard.sql en Supabase para guardar historial
            </span>
          )}
        </div>

        {logs.length === 0 ? (
          <p className="font-code text-xs text-white/40">
            Aún no hay envíos registrados desde el panel.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-code text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] tracking-widest text-white/40 uppercase">
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Asunto</th>
                  <th className="py-2 pr-3">Audiencia</th>
                  <th className="py-2 pr-3">Enviados</th>
                  <th className="py-2 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 text-white/45 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-3 text-white">{log.subject}</td>
                    <td className="py-2.5 pr-3 text-white/60 uppercase text-[10px]">
                      {log.audience}
                    </td>
                    <td className="py-2.5 pr-3 text-[#C8B89A]">
                      {log.sent_count}/{log.recipient_count}
                    </td>
                    <td className="py-2.5 text-right uppercase text-[10px]">
                      <span
                        className={
                          log.status === 'sent'
                            ? 'text-emerald-400'
                            : log.status === 'partial'
                              ? 'text-amber-300'
                              : 'text-red-400'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
