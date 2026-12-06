'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Lock, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react'

interface AdminLoginViewProps {
  onSuccess: (email: string) => void
}

export default function AdminLoginView({ onSuccess }: AdminLoginViewProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password || loading) return

    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Credenciales incorrectas.')
      } else {
        onSuccess(data.email || email.trim())
      }
    } catch {
      setError('Error de conexión con el servidor.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F2EB] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md border border-white/10 bg-[#0B0B0B]">
        <div className="h-[3px] bg-[#CC0000]" />
        <div className="p-8 sm:p-10 space-y-7">
          <div className="flex flex-col items-center text-center space-y-3">
            <Image
              src="/images/logo-grenade-white.png"
              alt="STENCIL2"
              width={36}
              height={58}
              className="h-12 w-auto object-contain"
              priority
            />
            <div className="space-y-1">
              <p className="font-code text-[10px] tracking-[0.3em] text-[#C8B89A] uppercase flex items-center justify-center gap-1.5">
                <Lock size={11} /> ACCESO PRIVADO
              </p>
              <h1 className="font-bebas text-3xl tracking-[0.12em] text-white uppercase">
                PANEL STENCIL2
              </h1>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block font-code text-[10px] tracking-widest text-white/50 uppercase"
              >
                Correo administrador
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="pedidos@stencil2.com"
                className="w-full bg-white/[0.04] border border-white/15 px-3.5 py-2.5 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block font-code text-[10px] tracking-widest text-white/50 uppercase"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-white/[0.04] border border-white/15 px-3.5 py-2.5 pr-10 font-code text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-[#C8B89A] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="border border-[#CC0000]/50 bg-[#CC0000]/10 px-3.5 py-2.5 font-code text-[11px] text-[#ff6b6b]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#F5F2EB] text-[#080808] hover:bg-white font-code text-xs font-bold tracking-[0.2em] uppercase py-3 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> VERIFICANDO...
                </>
              ) : (
                'ENTRAR AL PANEL'
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-code text-[10px] tracking-widest text-white/40 hover:text-white uppercase transition-colors"
            >
              <ArrowLeft size={12} /> Volver a la tienda
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
