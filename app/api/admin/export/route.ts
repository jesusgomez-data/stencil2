import { NextResponse } from 'next/server'
import ExcelJS from 'exceljs'
import { getAdminSession, unauthorizedAdminResponse } from '@/lib/adminAuth'
import { supabaseServer } from '@/lib/supabaseClient'
import type { DbOrder, OrderItemJson } from '@/types/database'

export const dynamic = 'force-dynamic'

const EUR_FMT = '#,##0.00 "€"'

const STATUS_STYLE: Record<
  string,
  { label: string; bg: string; fg: string }
> = {
  pending: { label: 'Pendiente', bg: 'FFF3F4F6', fg: 'FF4B5563' },
  paid: { label: 'Pagado', bg: 'FFECFDF5', fg: 'FF065F46' },
  processing: { label: 'En preparación', bg: 'FFFFFBEB', fg: 'FF92400E' },
  shipped: { label: 'Enviado', bg: 'FFEFF6FF', fg: 'FF1E40AF' },
  delivered: { label: 'Entregado', bg: 'FFD1FAE5', fg: 'FF064E3B' },
  cancelled: { label: 'Cancelado', bg: 'FFFEF2F2', fg: 'FF991B1B' },
  refunded: { label: 'Reembolsado', bg: 'FFFFF1F2', fg: 'FF9F1239' },
}

function colLetter(colIndex: number): string {
  let n = colIndex
  let s = ''
  while (n > 0) {
    const mod = (n - 1) % 26
    s = String.fromCharCode(65 + mod) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function addBrandBanner(
  ws: ExcelJS.Worksheet,
  colCount: number,
  title: string,
  subtitle: string
) {
  const lastCol = colLetter(colCount)

  // Fila 1: Título marca STENCIL2
  ws.mergeCells(`A1:${lastCol}1`)
  const r1 = ws.getRow(1)
  r1.height = 34
  const c1 = ws.getCell('A1')
  c1.value = `STENCIL2  ·  ${title.toUpperCase()}`
  c1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFF5F2EB' } }
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF080808' } }
  c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }

  // Fila 2: Subtítulo + fecha de generación
  ws.mergeCells(`A2:${lastCol}2`)
  const r2 = ws.getRow(2)
  r2.height = 20
  const c2 = ws.getCell('A2')
  const nowStr = new Date().toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  c2.value = `${subtitle}   |   Generado el ${nowStr}   |   www.stencil2.com`
  c2.font = { name: 'Calibri', size: 9.5, italic: false, color: { argb: 'FFC8B89A' } }
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E0E0E' } }
  c2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }

  // Fila 3: Franja roja de marca STENCIL2
  ws.mergeCells(`A3:${lastCol}3`)
  const r3 = ws.getRow(3)
  r3.height = 4
  ws.getCell('A3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCC0000' } }

  // Fila 4: Separador en blanco
  ws.getRow(4).height = 10
}

function styleTableHeader(row: ExcelJS.Row, colCount: number) {
  row.height = 26
  for (let i = 1; i <= colCount; i++) {
    const cell = row.getCell(i)
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFF5F2EB' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF141414' } }
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF2A2825' } },
      bottom: { style: 'medium', color: { argb: 'FFC8B89A' } },
      left: { style: 'thin', color: { argb: 'FF2A2825' } },
      right: { style: 'thin', color: { argb: 'FF2A2825' } },
    }
  }
}

function styleDataRow(row: ExcelJS.Row, colCount: number, isEven: boolean) {
  row.height = 22
  const bg = isEven ? 'FFF8F7F4' : 'FFFFFFFF'
  for (let i = 1; i <= colCount; i++) {
    const cell = row.getCell(i)
    cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1A1A1A' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFE5E2DC' } },
      left: { style: 'hair', color: { argb: 'FFEBE8E2' } },
      right: { style: 'hair', color: { argb: 'FFEBE8E2' } },
    }
  }
}

function styleTotalsRow(row: ExcelJS.Row, colCount: number) {
  row.height = 26
  for (let i = 1; i <= colCount; i++) {
    const cell = row.getCell(i)
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFF5F2EB' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF141414' } }
    cell.alignment = { vertical: 'middle', horizontal: i === 1 ? 'left' : 'right' }
    cell.border = {
      top: { style: 'medium', color: { argb: 'FFC8B89A' } },
      bottom: { style: 'medium', color: { argb: 'FF080808' } },
    }
  }
}

function configurePrint(ws: ExcelJS.Worksheet) {
  ws.pageSetup = {
    orientation: 'landscape',
    paperSize: 9, // A4
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  }
}

async function buildOrdersWorkbook(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'STENCIL2 Admin'
  wb.created = new Date()

  let orders: DbOrder[] = []
  if (supabaseServer) {
    const { data } = await supabaseServer
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1000)
    orders = (data || []) as DbOrder[]
  }

  const confirmedStatuses = new Set(['paid', 'processing', 'shipped', 'delivered'])
  const confirmedOrders = orders.filter((o) => confirmedStatuses.has(o.status))
  const totalRevenue = confirmedOrders.reduce((acc, o) => acc + (Number(o.total) || 0), 0)
  const avgTicket = confirmedOrders.length > 0 ? totalRevenue / confirmedOrders.length : 0
  const pendingShip = orders.filter((o) => o.status === 'paid' || o.status === 'processing').length

  // ==================== HOJA 1: PEDIDOS ====================
  const ws = wb.addWorksheet('Pedidos', {
    views: [{ state: 'frozen', ySplit: 8 }],
  })
  configurePrint(ws)

  const colCount = 16
  addBrandBanner(
    ws,
    colCount,
    'Reporte de Pedidos y Facturación',
    'JOINING CULTURE · España (EUR · IVA 21% incluido)'
  )

  // Fila 5-6: Bloque KPI resumen
  ws.getRow(5).height = 16
  ws.getRow(6).height = 24
  const kpis: Array<{ start: string; end: string; label: string; value: string | number; numFmt?: string }> = [
    { start: 'A', end: 'D', label: 'INGRESOS CONFIRMADOS (IVA INCL.)', value: totalRevenue, numFmt: EUR_FMT },
    { start: 'E', end: 'H', label: 'PEDIDOS CONFIRMADOS / TOTAL', value: `${confirmedOrders.length} / ${orders.length}` },
    { start: 'I', end: 'L', label: 'TICKET MEDIO', value: avgTicket, numFmt: EUR_FMT },
    { start: 'M', end: 'P', label: 'PENDIENTES DE ENVÍO', value: pendingShip },
  ]
  for (const kpi of kpis) {
    ws.mergeCells(`${kpi.start}5:${kpi.end}5`)
    ws.mergeCells(`${kpi.start}6:${kpi.end}6`)
    const lbl = ws.getCell(`${kpi.start}5`)
    lbl.value = kpi.label
    lbl.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF7A7368' } }
    lbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F2EB' } }
    lbl.alignment = { vertical: 'middle', horizontal: 'center' }
    lbl.border = {
      top: { style: 'thin', color: { argb: 'FFD8D2C5' } },
      left: { style: 'thin', color: { argb: 'FFD8D2C5' } },
      right: { style: 'thin', color: { argb: 'FFD8D2C5' } },
    }

    const val = ws.getCell(`${kpi.start}6`)
    val.value = kpi.value
    if (kpi.numFmt) val.numFmt = kpi.numFmt
    val.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF080808' } }
    val.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F2EB' } }
    val.alignment = { vertical: 'middle', horizontal: 'center' }
    val.border = {
      bottom: { style: 'thin', color: { argb: 'FFD8D2C5' } },
      left: { style: 'thin', color: { argb: 'FFD8D2C5' } },
      right: { style: 'thin', color: { argb: 'FFD8D2C5' } },
    }
  }
  ws.getRow(7).height = 10

  // Fila 8: Cabeceras de tabla
  const headers = [
    'Nº Pedido',
    'Fecha',
    'Estado',
    'Cliente',
    'Email',
    'Teléfono',
    'Ciudad / CP',
    'Uds.',
    'Subtotal',
    'Descuento',
    'Base Imp.',
    'IVA (21%)',
    'Envío',
    'Total',
    'Cupón',
    'Transportista / Tracking',
  ]
  const headerRow = ws.getRow(8)
  headers.forEach((h, idx) => {
    headerRow.getCell(idx + 1).value = h
  })
  styleTableHeader(headerRow, colCount)

  const widths = [20, 18, 15, 22, 28, 15, 20, 8, 13, 13, 13, 13, 11, 14, 16, 26]
  widths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w
  })

  // Filas de datos
  const startDataRow = 9
  orders.forEach((o, i) => {
    const row = ws.getRow(startDataRow + i)
    const items = Array.isArray(o.items) ? (o.items as OrderItemJson[]) : []
    const totalQty = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0)
    const total = Number(o.total) || 0
    const rawTaxable = Number(o.taxable_base) || 0
    const rawTax = Number(o.tax) || 0
    const taxableBase = rawTaxable > 0 ? rawTaxable : Number((total / 1.21).toFixed(2))
    const tax = rawTax > 0 ? rawTax : Number((total - taxableBase).toFixed(2))
    const st = STATUS_STYLE[o.status] || { label: o.status, bg: 'FFF3F4F6', fg: 'FF374151' }
    const cityCp = [o.shipping_address?.postalCode, o.shipping_address?.city]
      .filter(Boolean)
      .join(' ')
    const trackInfo = [o.carrier, o.tracking_number].filter(Boolean).join(' · ')

    row.values = [
      o.order_number,
      new Date(o.created_at).toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      st.label,
      o.customer_name || o.shipping_address?.name || '—',
      o.customer_email,
      o.customer_phone || o.shipping_address?.phone || '—',
      cityCp || '—',
      totalQty || items.length,
      Number(o.subtotal) || 0,
      Number(o.discount) || 0,
      taxableBase,
      tax,
      Number(o.shipping) || 0,
      total,
      o.promo_code || '',
      trackInfo,
    ]

    styleDataRow(row, colCount, i % 2 === 1)

    // Pedido en negrita
    row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF080808' } }
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' }

    // Badge de estado con color
    const statusCell = row.getCell(3)
    statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.bg } }
    statusCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: st.fg } }
    statusCell.alignment = { vertical: 'middle', horizontal: 'center' }

    // Unidades centrado
    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'center' }

    // Columnas monetarias (9..14)
    for (let c = 9; c <= 14; c++) {
      const cell = row.getCell(c)
      cell.numFmt = EUR_FMT
      cell.alignment = { vertical: 'middle', horizontal: 'right' }
    }
    row.getCell(14).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF080808' } }
    row.getCell(15).alignment = { vertical: 'middle', horizontal: 'center' }
  })

  // Fila de TOTALES con fórmulas reales
  const lastDataRow = startDataRow + orders.length - 1
  const totalRow = ws.getRow(startDataRow + orders.length)
  totalRow.getCell(1).value = `TOTALES (${orders.length} pedidos)`
  if (orders.length > 0) {
    totalRow.getCell(8).value = { formula: `SUM(H${startDataRow}:H${lastDataRow})` }
    totalRow.getCell(9).value = { formula: `SUM(I${startDataRow}:I${lastDataRow})` }
    totalRow.getCell(10).value = { formula: `SUM(J${startDataRow}:J${lastDataRow})` }
    totalRow.getCell(11).value = { formula: `SUM(K${startDataRow}:K${lastDataRow})` }
    totalRow.getCell(12).value = { formula: `SUM(L${startDataRow}:L${lastDataRow})` }
    totalRow.getCell(13).value = { formula: `SUM(M${startDataRow}:M${lastDataRow})` }
    totalRow.getCell(14).value = { formula: `SUM(N${startDataRow}:N${lastDataRow})` }
  }
  styleTotalsRow(totalRow, colCount)
  totalRow.getCell(8).alignment = { vertical: 'middle', horizontal: 'center' }
  for (let c = 9; c <= 14; c++) {
    totalRow.getCell(c).numFmt = EUR_FMT
    if (c === 14) {
      totalRow.getCell(c).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFC8B89A' } }
    }
  }

  ws.autoFilter = {
    from: 'A8',
    to: `${colLetter(colCount)}8`,
  }

  // ==================== HOJA 2: ARTÍCULOS VENDIDOS ====================
  const wsItems = wb.addWorksheet('Artículos Vendidos', {
    views: [{ state: 'frozen', ySplit: 5 }],
  })
  configurePrint(wsItems)

  const itemCols = 9
  addBrandBanner(
    wsItems,
    itemCols,
    'Detalle de Gafas y Artículos por Pedido',
    'Desglose de unidades vendidas por modelo y color'
  )

  const itemHeaders = [
    'Nº Pedido',
    'Fecha',
    'Estado',
    'Código',
    'Modelo / Producto',
    'Color',
    'Cant.',
    'Precio Unit.',
    'Total Línea',
  ]
  const itemHeaderRow = wsItems.getRow(5)
  itemHeaders.forEach((h, idx) => {
    itemHeaderRow.getCell(idx + 1).value = h
  })
  styleTableHeader(itemHeaderRow, itemCols)

  ;[20, 18, 15, 14, 28, 18, 9, 14, 15].forEach((w, idx) => {
    wsItems.getColumn(idx + 1).width = w
  })

  let itemRowIdx = 6
  const itemStartRow = 6
  for (const o of orders) {
    const items = Array.isArray(o.items) ? (o.items as OrderItemJson[]) : []
    const st = STATUS_STYLE[o.status] || { label: o.status, bg: 'FFF3F4F6', fg: 'FF374151' }
    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity) || 1)
      const unit = Number(item.price) || 0
      const row = wsItems.getRow(itemRowIdx)
      row.values = [
        o.order_number,
        new Date(o.created_at).toLocaleDateString('es-ES'),
        st.label,
        item.code || '—',
        item.name || 'Gafas STENCIL2',
        item.colorLabel || 'Estándar',
        qty,
        unit,
        Number((unit * qty).toFixed(2)),
      ]
      styleDataRow(row, itemCols, (itemRowIdx - itemStartRow) % 2 === 1)
      row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF080808' } }
      row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.bg } }
      row.getCell(3).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: st.fg } }
      row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(8).numFmt = EUR_FMT
      row.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' }
      row.getCell(9).numFmt = EUR_FMT
      row.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' }
      row.getCell(9).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF080808' } }
      itemRowIdx++
    }
  }

  const itemTotalRow = wsItems.getRow(itemRowIdx)
  itemTotalRow.getCell(1).value = `TOTALES (${itemRowIdx - itemStartRow} líneas)`
  if (itemRowIdx > itemStartRow) {
    itemTotalRow.getCell(7).value = { formula: `SUM(G${itemStartRow}:G${itemRowIdx - 1})` }
    itemTotalRow.getCell(9).value = { formula: `SUM(I${itemStartRow}:I${itemRowIdx - 1})` }
  }
  styleTotalsRow(itemTotalRow, itemCols)
  itemTotalRow.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' }
  itemTotalRow.getCell(9).numFmt = EUR_FMT
  itemTotalRow.getCell(9).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFC8B89A' } }

  wsItems.autoFilter = { from: 'A5', to: 'I5' }

  const arrayBuffer = await wb.xlsx.writeBuffer()
  return Buffer.from(arrayBuffer)
}

async function buildCommunityWorkbook(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'STENCIL2 Admin'
  wb.created = new Date()

  let subscribers: any[] = []
  let profiles: any[] = []
  let orders: any[] = []

  if (supabaseServer) {
    const [subsRes, profRes, ordRes] = await Promise.all([
      supabaseServer
        .from('newsletter_subscribers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000),
      supabaseServer
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000),
      supabaseServer.from('orders').select('customer_email, total, status, created_at'),
    ])
    subscribers = subsRes.data || []
    profiles = profRes.data || []
    orders = ordRes.data || []
  }

  // ==================== HOJA 1: NEWSLETTER ====================
  const wsSub = wb.addWorksheet('Newsletter', {
    views: [{ state: 'frozen', ySplit: 5 }],
  })
  configurePrint(wsSub)

  const subCols = 5
  const activeSubs = subscribers.filter((s) => s.is_active).length
  addBrandBanner(
    wsSub,
    subCols,
    'Comunidad & Suscriptores Newsletter',
    `Activos: ${activeSubs}  ·  Bajas: ${subscribers.length - activeSubs}  ·  Total: ${subscribers.length}`
  )

  const subHeaders = ['Email', 'Estado', 'Cupón Enviado', 'Origen', 'Fecha Suscripción']
  const subHeaderRow = wsSub.getRow(5)
  subHeaders.forEach((h, i) => {
    subHeaderRow.getCell(i + 1).value = h
  })
  styleTableHeader(subHeaderRow, subCols)
  ;[34, 14, 18, 16, 20].forEach((w, i) => {
    wsSub.getColumn(i + 1).width = w
  })

  subscribers.forEach((s, i) => {
    const row = wsSub.getRow(6 + i)
    row.values = [
      s.email,
      s.is_active ? 'Activo' : 'Baja',
      s.promo_code_sent || '—',
      (s.source || 'footer').toUpperCase(),
      new Date(s.created_at).toLocaleDateString('es-ES'),
    ]
    styleDataRow(row, subCols, i % 2 === 1)
    const stCell = row.getCell(2)
    stCell.alignment = { vertical: 'middle', horizontal: 'center' }
    stCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: s.is_active ? 'FFECFDF5' : 'FFF3F4F6' },
    }
    stCell.font = {
      name: 'Calibri',
      size: 9.5,
      bold: true,
      color: { argb: s.is_active ? 'FF065F46' : 'FF6B7280' },
    }
    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' }
  })
  wsSub.autoFilter = { from: 'A5', to: 'E5' }

  // ==================== HOJA 2: CLIENTES ====================
  const orderAgg = new Map<string, { count: number; spent: number; last: string | null }>()
  for (const o of orders) {
    const email = (o.customer_email || '').trim().toLowerCase()
    if (!email) continue
    const prev = orderAgg.get(email) || { count: 0, spent: 0, last: null }
    if (['paid', 'processing', 'shipped', 'delivered'].includes(o.status)) {
      prev.count += 1
      prev.spent = Number((prev.spent + (Number(o.total) || 0)).toFixed(2))
    }
    if (!prev.last || o.created_at > prev.last) prev.last = o.created_at
    orderAgg.set(email, prev)
  }

  const wsCust = wb.addWorksheet('Clientes', {
    views: [{ state: 'frozen', ySplit: 5 }],
  })
  configurePrint(wsCust)

  const custCols = 8
  addBrandBanner(
    wsCust,
    custCols,
    'Base de Clientes y Programa S2',
    `Total clientes registrados: ${profiles.length}`
  )

  const custHeaders = [
    'Nombre',
    'Email',
    'Teléfono',
    'Nivel',
    'Puntos S2',
    'Pedidos',
    'Total Gastado',
    'Último Pedido',
  ]
  const custHeaderRow = wsCust.getRow(5)
  custHeaders.forEach((h, i) => {
    custHeaderRow.getCell(i + 1).value = h
  })
  styleTableHeader(custHeaderRow, custCols)
  ;[24, 30, 16, 12, 12, 11, 16, 16].forEach((w, i) => {
    wsCust.getColumn(i + 1).width = w
  })

  profiles.forEach((p, i) => {
    const stats = orderAgg.get((p.email || '').trim().toLowerCase()) || {
      count: 0,
      spent: 0,
      last: null,
    }
    const row = wsCust.getRow(6 + i)
    row.values = [
      p.full_name || '—',
      p.email,
      p.phone || '—',
      String(p.tier || 'member').toUpperCase(),
      Number(p.loyalty_points) || 0,
      stats.count,
      stats.spent,
      stats.last ? new Date(stats.last).toLocaleDateString('es-ES') : '—',
    ]
    styleDataRow(row, custCols, i % 2 === 1)
    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(7).numFmt = EUR_FMT
    row.getCell(7).alignment = { vertical: 'middle', horizontal: 'right' }
    row.getCell(7).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF080808' } }
    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'center' }
  })

  const custTotalRow = wsCust.getRow(6 + profiles.length)
  custTotalRow.getCell(1).value = `TOTALES (${profiles.length} clientes)`
  if (profiles.length > 0) {
    const endR = 5 + profiles.length
    custTotalRow.getCell(5).value = { formula: `SUM(E6:E${endR})` }
    custTotalRow.getCell(6).value = { formula: `SUM(F6:F${endR})` }
    custTotalRow.getCell(7).value = { formula: `SUM(G6:G${endR})` }
  }
  styleTotalsRow(custTotalRow, custCols)
  custTotalRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' }
  custTotalRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' }
  custTotalRow.getCell(7).numFmt = EUR_FMT
  custTotalRow.getCell(7).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFC8B89A' } }

  wsCust.autoFilter = { from: 'A5', to: 'H5' }

  const arrayBuffer = await wb.xlsx.writeBuffer()
  return Buffer.from(arrayBuffer)
}

export async function GET(req: Request) {
  const session = getAdminSession()
  if (!session) return unauthorizedAdminResponse()

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') === 'newsletter' ? 'newsletter' : 'orders'
  const dateStamp = new Date().toISOString().slice(0, 10)

  try {
    const buffer =
      type === 'newsletter' ? await buildCommunityWorkbook() : await buildOrdersWorkbook()
    const filename =
      type === 'newsletter'
        ? `STENCIL2-Comunidad-${dateStamp}.xlsx`
        : `STENCIL2-Pedidos-${dateStamp}.xlsx`

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    console.error('[Admin Export XLSX]:', err)
    return NextResponse.json(
      { error: 'Error generando el archivo Excel.' },
      { status: 500 }
    )
  }
}
