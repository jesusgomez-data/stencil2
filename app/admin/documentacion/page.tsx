import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  ArrowLeft,
  LayoutDashboard,
  Package,
  Mail,
  Users,
  Glasses,
  Tag,
  MessageSquare,
  FileSpreadsheet,
  ShieldCheck,
  CheckCircle2,
  Truck,
  Sparkles,
  Send,
  Lock,
} from 'lucide-react'
import { getAdminSession } from '@/lib/adminAuth'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Documentación Admin | STENCIL2',
  robots: {
    index: false,
    follow: false,
  },
}

const SECTIONS = [
  { id: 'flujo', label: 'Flujo diario' },
  { id: 'resumen', label: 'Resumen & Excel' },
  { id: 'pedidos', label: 'Pedidos & Envíos' },
  { id: 'correos', label: 'Correos STENCIL2' },
  { id: 'gestion', label: 'Clientes, Stock y Cupones' },
  { id: 'soporte', label: 'Soporte & B2B' },
  { id: 'seguridad', label: 'Seguridad' },
]

const ORDER_STATES = [
  { name: 'Pendiente', style: 'text-white/60 border-white/25', desc: 'Pedido iniciado en checkout pero aún sin confirmación final de pago de Stripe.' },
  { name: 'Pagado', style: 'text-[#C8B89A] border-[#C8B89A]/50', desc: 'Pago confirmado por Stripe. Listo para preparar y empaquetar.' },
  { name: 'En preparación', style: 'text-amber-300 border-amber-400/40', desc: 'El equipo está revisando y preparando las gafas en almacén.' },
  { name: 'Enviado', style: 'text-sky-300 border-sky-400/40', desc: 'Entregado al transportista con número de seguimiento asignado.' },
  { name: 'Entregado', style: 'text-emerald-400 border-emerald-400/40', desc: 'Pedido recibido por el cliente. Ciclo de venta completado.' },
  { name: 'Cancelado / Reembolsado', style: 'text-red-400 border-red-400/40', desc: 'Pedido anulado o devuelto. No suma en los ingresos confirmados.' },
]

export default function AdminDocsPage() {
  const session = getAdminSession()
  if (!session) {
    redirect('/admin')
  }

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F2EB]">
      {/* Franja roja STENCIL2 */}
      <div className="h-[3px] bg-[#CC0000]" />

      {/* Header sticky */}
      <header className="sticky top-0 z-30 bg-[#080808]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo-grenade-white.png"
              alt="STENCIL2"
              width={24}
              height={38}
              className="h-8 w-auto object-contain"
            />
            <div>
              <p className="font-bebas text-xl tracking-[0.14em] text-white leading-none">
                DOCUMENTACIÓN DEL PANEL
              </p>
              <p className="font-code text-[9px] tracking-[0.22em] text-[#C8B89A] uppercase">
                MANUAL OPERATIVO · STENCIL2
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5F2EB] text-[#080808] hover:bg-white font-code text-[10px] font-bold tracking-widest uppercase transition-colors"
          >
            <ArrowLeft size={13} /> Volver al panel
          </Link>
        </div>

        {/* Navegación rápida por secciones */}
        <div className="border-t border-white/[0.06] bg-[#060606]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto no-scrollbar py-2.5">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="px-3 py-1 border border-white/10 hover:border-[#C8B89A] font-code text-[10px] tracking-widest uppercase text-white/60 hover:text-white whitespace-nowrap transition-colors"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Hero intro */}
        <section className="border border-white/10 bg-[#0B0B0B] p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-[#CC0000]" />
          <div className="space-y-3 max-w-3xl">
            <p className="font-code text-[10px] tracking-[0.3em] text-[#C8B89A] uppercase">
              CENTRO DE CONTROL · JOINING CULTURE
            </p>
            <h1 className="font-bebas text-4xl sm:text-5xl tracking-[0.08em] text-white leading-none">
              CÓMO USAR TU DASHBOARD DE STENCIL2
            </h1>
            <p className="font-code text-xs sm:text-[13px] text-white/65 leading-relaxed">
              Esta guía explica paso a paso cómo operar la tienda día a día: gestionar pedidos y
              números de seguimiento, enviar correos oficiales con el diseño negro/crema de
              STENCIL2, descargar reportes Excel profesionales, controlar el stock de gafas y
              atender clientes o distribuidores B2B.
            </p>
          </div>
        </section>

        {/* 1. Flujo diario recomendado */}
        <section id="flujo" className="scroll-mt-32 space-y-4">
          <div>
            <p className="font-code text-[10px] tracking-[0.28em] text-[#C8B89A] uppercase">
              RUTINA RECOMENDADA
            </p>
            <h2 className="font-bebas text-3xl tracking-wider text-white">
              EL FLUJO DIARIO EN 4 PASOS
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: '01',
                title: 'REVISA PENDIENTES',
                icon: LayoutDashboard,
                desc: 'Entra en Resumen & Reportes. Si la tarjeta "Pendientes de envío" marca en rojo, tienes pedidos pagados esperando preparación.',
              },
              {
                num: '02',
                title: 'AÑADE EL TRACKING',
                icon: Truck,
                desc: 'Abre Pedidos & Envíos, haz clic en el pedido, elige el transportista, pega el código de seguimiento y cambia el estado a Enviado.',
              },
              {
                num: '03',
                title: 'NOTIFICA AL CLIENTE',
                icon: Send,
                desc: 'Deja marcada la casilla de notificación al guardar: el sistema envía automáticamente el correo oficial STENCIL2 con el tracking.',
              },
              {
                num: '04',
                title: 'CONTROL Y REPORTES',
                icon: FileSpreadsheet,
                desc: 'Descarga tus Excel (.xlsx) para contabilidad, revisa alertas de stock bajo y responde mensajes de contacto o leads B2B.',
              },
            ].map(({ num, title, icon: Icon, desc }) => (
              <div key={num} className="border border-white/10 bg-[#0B0B0B] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bebas text-3xl text-[#C8B89A] tracking-wider">{num}</span>
                  <Icon size={16} className="text-white/40" />
                </div>
                <h3 className="font-code text-xs font-bold tracking-widest text-white uppercase">
                  {title}
                </h3>
                <p className="font-code text-[11px] text-white/55 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Resumen, Reportes y Excel */}
        <section id="resumen" className="scroll-mt-32 border border-white/10 bg-[#0B0B0B] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <LayoutDashboard size={20} className="text-[#C8B89A]" />
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                MÓDULO 01
              </p>
              <h2 className="font-bebas text-3xl tracking-wider text-white leading-none">
                RESUMEN, REPORTES Y EXPORTACIÓN EXCEL (.XLSX)
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3 font-code text-xs text-white/70 leading-relaxed">
              <p className="text-white font-bold uppercase tracking-wider text-[11px]">
                Qué puedes hacer aquí:
              </p>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#C8B89A] mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-white">Filtrar por periodo</strong> (7 días, 30 días, 90
                    días o Histórico completo) para ver ingresos con IVA incluido, ticket medio,
                    evolución diaria y modelos más vendidos.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#C8B89A] mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-white">Recibir reporte por email:</strong> envía a tu
                    correo de administrador un resumen ejecutivo completo con ventas, pendientes,
                    top modelos y alertas de stock bajo.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={14} className="text-[#C8B89A] mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-white">Alertas de Stock Bajo:</strong> muestra
                    automáticamente cualquier modelo activo con menos de 10 unidades.
                  </span>
                </li>
              </ul>
            </div>

            <div className="border border-white/10 bg-[#070707] p-5 space-y-3">
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase flex items-center gap-1.5">
                <FileSpreadsheet size={13} /> Qué incluyen tus archivos Excel (.xlsx)
              </p>
              <div className="space-y-2.5 font-code text-[11px] text-white/65">
                <div className="border-l-2 border-[#CC0000] pl-3">
                  <p className="text-white font-bold">Excel Pedidos (.xlsx)</p>
                  <p>
                    2 hojas: <strong className="text-white/90">Pedidos</strong> (con KPIs arriba,
                    Base Imponible + IVA 21%, estados en color y fila TOTALES con fórmulas =SUM) y{' '}
                    <strong className="text-white/90">Artículos Vendidos</strong> (detalle por
                    modelo y color).
                  </p>
                </div>
                <div className="border-l-2 border-[#C8B89A] pl-3">
                  <p className="text-white font-bold">Excel Comunidad (.xlsx)</p>
                  <p>
                    2 hojas: <strong className="text-white/90">Newsletter</strong> (activos/bajas,
                    cupón, origen) y <strong className="text-white/90">Clientes</strong> (nivel,
                    puntos S2, nº pedidos y gasto total).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Pedidos & Seguimiento */}
        <section id="pedidos" className="scroll-mt-32 border border-white/10 bg-[#0B0B0B] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <Package size={20} className="text-[#C8B89A]" />
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                MÓDULO 02
              </p>
              <h2 className="font-bebas text-3xl tracking-wider text-white leading-none">
                PEDIDOS Y SEGUIMIENTO DE ENVÍOS
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3 font-code text-xs text-white/70">
              <p className="text-white font-bold uppercase tracking-wider text-[11px]">
                Cómo gestionar un envío paso a paso:
              </p>
              <ol className="space-y-2.5 list-decimal list-inside">
                <li>Usa el buscador o los botones de filtro para localizar el pedido.</li>
                <li>Haz clic sobre la fila del pedido para desplegar la dirección, gafas y editor.</li>
                <li>
                  Cambia el <strong className="text-white">Estado</strong> (ej. de Pagado a{' '}
                  <strong className="text-sky-300">Enviado</strong>), selecciona el{' '}
                  <strong className="text-white">Transportista</strong> y pega el{' '}
                  <strong className="text-white">Nº de seguimiento</strong> y URL opcional.
                </li>
                <li>
                  Si dejas marcada la casilla{' '}
                  <strong className="text-[#C8B89A]">Notificar al cliente por email</strong>, el
                  cliente recibirá un correo oficial con su tarjeta de tracking y botón de
                  seguimiento. Puedes añadir una nota personalizada antes de pulsar Guardar.
                </li>
                <li>
                  Si necesitas escribir un correo libre sobre ese pedido, pulsa{' '}
                  <strong className="text-white">Redactar correo libre</strong> y se abrirá el
                  Estudio de Correos pre-rellenado.
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase mb-2">
                Significado de cada estado
              </p>
              {ORDER_STATES.map((st) => (
                <div
                  key={st.name}
                  className="flex items-start gap-3 border border-white/[0.06] bg-[#070707] px-3.5 py-2.5"
                >
                  <span
                    className={`border px-2 py-0.5 font-code text-[9px] uppercase tracking-wider whitespace-nowrap mt-0.5 ${st.style}`}
                  >
                    {st.name}
                  </span>
                  <p className="font-code text-[11px] text-white/60 leading-snug">{st.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Estudio de Correos STENCIL2 */}
        <section id="correos" className="scroll-mt-32 border border-white/10 bg-[#0B0B0B] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <Mail size={20} className="text-[#C8B89A]" />
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                MÓDULO 03
              </p>
              <h2 className="font-bebas text-3xl tracking-wider text-white leading-none">
                ESTUDIO DE CORREOS STENCIL2
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="border border-white/10 bg-[#070707] p-5 space-y-2.5">
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase flex items-center gap-1.5">
                <Sparkles size={12} /> 1. Elige plantilla y audiencia
              </p>
              <p className="font-code text-[11px] text-white/65 leading-relaxed">
                Carga con 1 clic una plantilla base (<em>Nuevo Drop</em>, <em>Oferta con Cupón</em>,{' '}
                <em>Atención al Cliente</em> o <em>Aviso de Envío</em>) y elige destinatarios:
                correo individual (o varios separados por coma), todos los suscriptores activos del
                Newsletter o todos los clientes registrados.
              </p>
            </div>

            <div className="border border-white/10 bg-[#070707] p-5 space-y-2.5">
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                2. Trucos de formato del cuerpo
              </p>
              <div className="font-code text-[11px] text-white/65 space-y-2">
                <p>
                  • Usa <code className="text-[#C8B89A] bg-white/5 px-1.5 py-0.5">**texto**</code>{' '}
                  para resaltar palabras en <strong className="text-white">negrita</strong>.
                </p>
                <p>
                  • Empieza líneas con <code className="text-[#C8B89A] bg-white/5 px-1.5 py-0.5">- </code>{' '}
                  para crear listas con viñetas.
                </p>
                <p>• Separa párrafos dejando una línea en blanco.</p>
                <p>• Añade un Cupón o Botón CTA opcional y mira el resultado al instante.</p>
              </div>
            </div>

            <div className="border border-white/10 bg-[#070707] p-5 space-y-2.5">
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                3. Vista previa y envío seguro
              </p>
              <p className="font-code text-[11px] text-white/65 leading-relaxed">
                Revisa la <strong className="text-white">Vista previa real</strong> en modo
                escritorio o móvil. Antes de un envío masivo, pulsa siempre{' '}
                <strong className="text-white">Enviar prueba</strong> para recibirlo primero en tu
                bandeja. Los envíos masivos incluyen automáticamente el enlace legal de baja firmado
                con 1 clic.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Clientes, Catálogo y Cupones */}
        <section id="gestion" className="scroll-mt-32 grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="border border-white/10 bg-[#0B0B0B] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Users size={18} className="text-[#C8B89A]" />
              <h3 className="font-bebas text-2xl tracking-wider text-white">CLIENTES & CLUB</h3>
            </div>
            <p className="font-code text-[11px] text-white/65 leading-relaxed">
              Consulta el listado de clientes con su nivel (<em>member, silver, gold, vip</em>),
              puntos S2 acumulados, número de pedidos y gasto total. Alterna a la vista{' '}
              <strong className="text-white">Newsletter</strong> para ver suscriptores activos y
              bajas. Pulsa <strong className="text-white">Escribir</strong> en cualquier cliente
              para enviarle un correo directo.
            </p>
          </div>

          <div className="border border-white/10 bg-[#0B0B0B] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Glasses size={18} className="text-[#C8B89A]" />
              <h3 className="font-bebas text-2xl tracking-wider text-white">CATÁLOGO & STOCK</h3>
            </div>
            <p className="font-code text-[11px] text-white/65 leading-relaxed">
              Modifica en línea el <strong className="text-white">precio (€)</strong>, el{' '}
              <strong className="text-white">stock disponible</strong>, si el modelo está{' '}
              <strong className="text-white">activo</strong> en la tienda o marcado como{' '}
              <strong className="text-white">destacado</strong>. Los modelos con menos de 10
              unidades se resaltan en rojo. Pulsa <strong className="text-white">Guardar</strong> en
              la fila para persistir el cambio en Supabase.
            </p>
          </div>

          <div className="border border-white/10 bg-[#0B0B0B] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Tag size={18} className="text-[#C8B89A]" />
              <h3 className="font-bebas text-2xl tracking-wider text-white">CUPONES</h3>
            </div>
            <p className="font-code text-[11px] text-white/65 leading-relaxed">
              Crea nuevos códigos promocionales (porcentaje, importe fijo en € o envío gratis),
              define pedido mínimo y límite máximo de usos. Puedes activar o desactivar cualquier
              cupón al instante y ver cuántos usos lleva cada campaña.
            </p>
          </div>
        </section>

        {/* 6. Soporte & B2B */}
        <section id="soporte" className="scroll-mt-32 border border-white/10 bg-[#0B0B0B] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <MessageSquare size={20} className="text-[#C8B89A]" />
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                MÓDULO 07
              </p>
              <h2 className="font-bebas text-3xl tracking-wider text-white leading-none">
                SOPORTE AL CLIENTE Y DISTRIBUIDORES B2B
              </h2>
            </div>
          </div>
          <p className="font-code text-xs text-white/70 leading-relaxed max-w-4xl">
            Centraliza todos los mensajes enviados desde el formulario de{' '}
            <strong className="text-white">/contacto</strong> y todas las solicitudes de ópticas o
            tiendas interesadas en ser <strong className="text-white">Distribuidor Oficial B2B</strong>.
            Cambia el estado de cada solicitud (Nuevo → En curso → Resuelto / Pendiente → Contactado
            → Aprobado) y usa el botón <strong className="text-[#C8B89A]">Responder</strong> para
            contestar directamente con la plantilla oficial de STENCIL2.
          </p>
        </section>

        {/* 7. Seguridad y acceso */}
        <section id="seguridad" className="scroll-mt-32 border border-white/10 bg-[#0B0B0B] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <ShieldCheck size={20} className="text-[#C8B89A]" />
            <div>
              <p className="font-code text-[10px] tracking-widest text-[#C8B89A] uppercase">
                ACCESO Y PRIVACIDAD
              </p>
              <h2 className="font-bebas text-3xl tracking-wider text-white leading-none">
                SEGURIDAD DEL PANEL
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-code text-[11px] text-white/65">
            <div className="border border-white/[0.06] bg-[#070707] p-4 space-y-1.5">
              <p className="text-white font-bold uppercase flex items-center gap-1.5">
                <Lock size={12} className="text-[#C8B89A]" /> Acceso discreto
              </p>
              <p>
                El acceso está oculto tras el candado al final del footer y bloqueado frente a
                buscadores (<code className="text-white/80">noindex, nofollow</code>).
              </p>
            </div>
            <div className="border border-white/[0.06] bg-[#070707] p-4 space-y-1.5">
              <p className="text-white font-bold uppercase">Sesión cifrada (24h)</p>
              <p>
                Al iniciar sesión se crea una cookie <code className="text-white/80">HttpOnly</code>{' '}
                firmada con HMAC-SHA256 y protección anti-fuerza bruta (10 intentos / 15 min).
              </p>
            </div>
            <div className="border border-white/[0.06] bg-[#070707] p-4 space-y-1.5">
              <p className="text-white font-bold uppercase">Cambiar contraseña</p>
              <p>
                Para cambiar tu clave, actualiza <code className="text-white/80">ADMIN_PASSWORD</code>{' '}
                en Vercel (Settings → Environment Variables) y redespliega.
              </p>
            </div>
          </div>
        </section>

        {/* Footer volver */}
        <div className="pt-4 pb-8 flex items-center justify-between border-t border-white/10">
          <p className="font-code text-[10px] tracking-widest text-white/30 uppercase">
            STENCIL2 · MANUAL INTERNO DE ADMINISTRACIÓN
          </p>
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 font-code text-[10px] tracking-widest text-[#C8B89A] hover:text-white uppercase transition-colors"
          >
            <ArrowLeft size={12} /> Volver al Dashboard
          </Link>
        </div>
      </main>
    </div>
  )
}
