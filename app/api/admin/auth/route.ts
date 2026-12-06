import { NextResponse } from 'next/server'
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  getAdminCookieOptions,
  getAdminSession,
  verifyAdminCredentials,
} from '@/lib/adminAuth'
import { checkRateLimit } from '@/lib/security'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = getAdminSession()
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 })
  }
  return NextResponse.json({
    authenticated: true,
    email: session.email,
  })
}

export async function POST(req: Request) {
  const rate = checkRateLimit(req, {
    namespace: 'admin-login',
    limit: 10,
    windowMs: 15 * 60 * 1000,
  })
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Demasiados intentos de acceso. Inténtalo de nuevo en ${Math.ceil(rate.retryAfterSeconds / 60)} min.`,
      },
      { status: 429 }
    )
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 })
  }

  const email = typeof body.email === 'string' ? body.email : ''
  const password = typeof body.password === 'string' ? body.password : ''

  const result = await verifyAdminCredentials(email, password)
  if (!result.ok || !result.email) {
    return NextResponse.json(
      { error: result.error || 'Credenciales incorrectas.' },
      { status: 401 }
    )
  }

  const token = createAdminSessionToken(result.email)
  if (!token) {
    return NextResponse.json(
      { error: 'Error de configuración: falta ADMIN_SESSION_SECRET en el servidor.' },
      { status: 500 }
    )
  }

  const response = NextResponse.json({
    ok: true,
    email: result.email,
  })
  response.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminCookieOptions())
  return response
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    ...getAdminCookieOptions(),
    maxAge: 0,
  })
  return response
}
