// Métricas que se muestran en el portal de cliente de JGStudio (visitas y leads).
// Se escriben en el proyecto "Stencil2" de la base de JGStudio, no en la base de la tienda.

const JGS_SUPABASE_URL = 'https://qxgfijtibracrrlhceeo.supabase.co'
const JGS_PUBLIC_KEY = 'sb_publishable_SAujRd5vtbNvHU4pxJj5Kw_iEvTbs8w'
export const JGS_PROJECT_ID = '29ecfe7e-1e59-43ea-a52d-7b00e7bcabcc'

type Metric = 'visitas' | 'leads'

/**
 * Suma 1 a una métrica del proyecto. Nunca lanza error: si JGStudio no responde,
 * la acción del cliente (p. ej. suscribirse) sigue funcionando igual.
 */
export async function incrementJgsMetric(metric: Metric): Promise<void> {
  const headers = {
    apikey: JGS_PUBLIC_KEY,
    Authorization: `Bearer ${JGS_PUBLIC_KEY}`,
  }
  const rowUrl = `${JGS_SUPABASE_URL}/rest/v1/proyectos?id=eq.${JGS_PROJECT_ID}`

  try {
    const res = await fetch(`${rowUrl}&select=${metric}`, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    if (!res.ok) throw new Error(`lectura ${res.status}`)
    const rows = (await res.json()) as Array<Record<Metric, string | null>>
    const current = parseInt(rows[0]?.[metric] ?? '0', 10) || 0

    const patch = await fetch(rowUrl, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ [metric]: String(current + 1) }),
      signal: AbortSignal.timeout(4000),
    })
    if (!patch.ok) throw new Error(`escritura ${patch.status}`)
  } catch (error) {
    console.error(`[JGStudio metrics] No se pudo sumar 1 a ${metric}:`, error)
  }
}
