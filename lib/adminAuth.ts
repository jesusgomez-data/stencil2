import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { supabaseServer } from '@/lib/supabaseClient'
import { isValidEmail, normalizeEmail } from '@/lib/security'

export const ADMIN_SESSION_COOKIE = 'stencil2_admin_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 // 24 horas

export interface AdminSession {
  email: string
  iat: number
  exp: number
}

function getSessionSecret(): string {
  const candidates = [
    process.env.ADMIN_SESSION_SECRET?.trim(),
    process.env.UNSUBSCRIBE_SECRET?.trim(),
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  ]
  for (const secret of candidates) {
    if (secret && secret.length >= 16) return secret
  }
  if (process.env.NODE_ENV !== 'production') {
    return 'stencil2-dev-admin-session-secret-local-only'
  }
  return ''
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value).digest()
}

function safeEqualString(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b))
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('hex')
}

export function createAdminSessionToken(email: string): string | null {
  const secret = getSessionSecret()
  if (!secret) return null

  const now = Math.floor(Date.now() / 1000)
  const payload: AdminSession = {
    email: normalizeEmail(email),
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const signature = signPayload(payloadB64, secret)
  return `${payloadB64}.${signature}`
}

export function verifyAdminSessionToken(token: string | undefined | null): AdminSession | null {
  if (!token || typeof token !== 'string') return null
  const secret = getSessionSecret()
  if (!secret) return null

  const dotIdx = token.indexOf('.')
  if (dotIdx <= 0) return null

  const payloadB64 = token.slice(0, dotIdx)
  const signature = token.slice(dotIdx + 1)
  if (!payloadB64 || !signature) return null

  const expected = signPayload(payloadB64, secret)
  try {
    const sigBuf = Buffer.from(signature, 'hex')
    const expBuf = Buffer.from(expected, 'hex')
    if (sigBuf.length === 0 || sigBuf.length !== expBuf.length) return null
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null

    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AdminSession
    if (!decoded || typeof decoded.email !== 'string' || typeof decoded.exp !== 'number') {
      return null
    }
    const now = Math.floor(Date.now() / 1000)
    if (decoded.exp <= now) return null

    return decoded
  } catch {
    return null
  }
}

export function getAdminSession(): AdminSession | null {
  try {
    const cookieStore = cookies()
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value
    return verifyAdminSessionToken(token)
  } catch {
    return null
  }
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  }
}

export function unauthorizedAdminResponse() {
  return NextResponse.json(
    { error: 'No autorizado. Inicia sesión como administrador.' },
    { status: 401 }
  )
}

export async function verifyAdminCredentials(
  rawEmail: string,
  rawPassword: string
): Promise<{ ok: boolean; email?: string; error?: string }> {
  if (!isValidEmail(rawEmail) || typeof rawPassword !== 'string' || rawPassword.length < 4) {
    return { ok: false, error: 'Introduce un correo y contraseña válidos.' }
  }

  const email = normalizeEmail(rawEmail)
  const password = rawPassword

  // 1. Verificación contra variables de entorno (ADMIN_EMAIL / ADMIN_PASSWORD)
  const envPassword = process.env.ADMIN_PASSWORD?.trim()
  const envEmailRaw = (
    process.env.ADMIN_EMAIL ||
    process.env.EMAIL_ADMIN_TO ||
    'pedidos@stencil2.com'
  )
    .trim()
    .toLowerCase()

  if (envPassword) {
    const emailMatch = safeEqualString(email, envEmailRaw)
    const passMatch = safeEqualString(password, envPassword)
    if (emailMatch && passMatch) {
      return { ok: true, email }
    }
  }

  // 2. Fallback: Supabase Auth con perfil role = 'admin'
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

  if (supabaseUrl && supabaseAnonKey && supabaseServer) {
    try {
      const authClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      const { data: authData, error: authError } = await authClient.auth.signInWithPassword({
        email,
        password,
      })

      if (!authError && authData.user) {
        const { data: profile } = await supabaseServer
          .from('profiles')
          .select('role, email')
          .eq('email', email)
          .maybeSingle()

        if (profile?.role === 'admin') {
          return { ok: true, email }
        }
      }
    } catch {
      // Silencioso: no exponer detalles internos de autenticación
    }
  }

  if (!envPassword && (!supabaseUrl || !supabaseAnonKey)) {
    return {
      ok: false,
      error:
        'Configura ADMIN_EMAIL y ADMIN_PASSWORD en las variables de entorno (.env.local / Vercel).',
    }
  }

  return { ok: false, error: 'Correo o contraseña incorrectos.' }
}
