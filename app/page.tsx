'use client'

import Link from 'next/link'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight, Shield, Award,
  ChevronLeft, ChevronRight, Plus, ChevronUp, ChevronDown,
  Home, Search, Compass, LayoutGrid, Play, AlignJustify, Grid3x3,
  Volume2, VolumeX, Pause, X, Maximize2, Check, ShoppingBag
} from 'lucide-react'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import Viewer3D, { FRAME_COLORS } from '@/components/Viewer3D'
import ProductGallery from '@/components/ProductGallery'
import ShareButton from '@/components/ShareButton'
import FavoriteButton from '@/components/FavoriteButton'
import { PRODUCTS, getSavingsPercent } from '@/lib/products'
import { useCart } from '@/context/CartContext'
import IntroAnimation from '@/components/IntroAnimation'
import EditorialHeroBanner from '@/components/EditorialHeroBanner'
import EditorialBanner from '@/components/EditorialBanner'
import ModelsHeroSection from '@/components/ModelsHeroSection'
import CraftsmanshipSection from '@/components/CraftsmanshipSection'

/* ─── Data ────────────────────────────────────────────────────────── */

const LEFT_NAV = [
  { id: 'inicio',      Icon: Home,        label: 'Inicio'      },
  { id: 'buscar',      Icon: Search,      label: 'Buscar'      },
  { id: 'explorar',    Icon: Compass,     label: 'Explorar'    },
  { id: 'colecciones', Icon: LayoutGrid,  label: 'Colecciones' },
  { id: 'video',       Icon: Play,        label: 'Video'       },
  { id: 'lista',       Icon: AlignJustify,label: 'Lista'       },
  { id: 'grid',        Icon: Grid3x3,     label: 'Grid'        },
]

const TRUST_BADGES = [
  { Icon: Shield,     title: 'PAGOS SEGUROS', desc: 'Tus datos siempre protegidos'  },
  { Icon: Award,      title: 'GARANTÍA',      desc: '30 días de garantía'           },
]

interface CollectionProduct {
  id: string
  name: string
  subtitle?: string
  price: string
  frameColor: string
  bgColor: string
  isNew: boolean
  whiteBg: boolean
}

const COLLECTION_PRODUCTS: CollectionProduct[] = [
  {
    id:              'onyx-black',
    name:            'IBZEN -SOIRESNAES',
    subtitle:        'Edición limitada',
    price:           '44.90',
    frameColor:      '#111111',
    bgColor:         '#030303',
    isNew:           false,
    whiteBg:         false,
  },
  {
    id:              'classic-blue',
    name:            'FLERSY - SOIRES NAES',
    subtitle:        'Edición limitada',
    price:           '44.90',
    frameColor:      '#C4822A',
    bgColor:         '#040404',
    isNew:           false,
    whiteBg:         false,
  },
  {
    id:              'olive-crystal',
    name:            'BLACKEYE - UTK',
    subtitle:        'Edición limitada',
    price:           '44.90',
    frameColor:      '#3A5A28',
    bgColor:         '#050505',
    isNew:           false,
    whiteBg:         false,
  },
  {
    id:              'smoke-grey',
    name:            'Ruben - Smoke Tropical',
    subtitle:        'Edición limitada',
    price:           '44.90',
    frameColor:      '#555555',
    bgColor:         '#080808',
    isNew:           false,
    whiteBg:         false,
  },
]

const MODEL_ALIASES: Record<string, string[]> = {
  'classic-blue': ['flersy', 'soires', 'naes', 'flersy - soires naes', 'flersy soires naes', 'flersy - naes soires', 'flersy naes soires', 'flersy - soires', 'flersy soires', 'kso-kc', 'kso kc', 'kso', 'kc', 'wayfarer', 'glt6652', 'glt6652-c4', 'azul', 'negro', 'havana', 'verde', 'classic blue'],
  'onyx-black': ['ibsen', 'ibzen', 'soires', 'naes', 'ibsen soires naes', 'ibzen-soires naes', 'ibzen - soires naes', 'wayfarer', 'glt6642', 'glt6642-c1', 'carey', 'ambar', 'negro', 'onyx black', 'camaleon'],
  'olive-crystal': ['blackeye', 'utk', 'blackeye - utk', 'tropical', 'smoke', 'tropical smoke', 'magmaflow', 'magma', 'round', 'redonda', 'glt96153', 'glt96153s-c4', 'habana', 'verde', 'olive crystal'],
  'smoke-grey': ['ruben', 'rubel', 'ruben smoke tropical', 'rubel smoke tropical', 'spice', 'fler', 'spice fler', 'smoke grey', 'smoke', 'grey', 'gris', 'sport', 'deportiva', 'glt6630', 'glt6630-c3', 'tr90', 'negro', 'smoke tropical']
}

const POPULAR_SEARCH_MODELS = [
  { label: 'FLERSY - SOIRES NAES', query: 'FLERSY - SOIRES NAES' },
  { label: 'IBZEN - SOIRES NAES', query: 'IBZEN - SOIRES NAES' },
  { label: 'BLACKEYE - UTK', query: 'BLACKEYE - UTK' },
  { label: 'RUBEN SMOKE TROPICAL', query: 'RUBEN SMOKE TROPICAL' },
]

const POPULAR_SEARCH_STYLES = [
  { label: 'WAYFARER', query: 'wayfarer' },
  { label: 'ROUND', query: 'round' },
  { label: 'SPORT', query: 'sport' },
  { label: 'CAREY', query: 'carey' },
]

/* ─── HERO ────────────────────────────────────────────────────────── */

const HERO_PARTICLES = [
  { x: 8,  size: 3, dur: 14, delay: 0,   warm: true  },
  { x: 16, size: 2, dur: 18, delay: 4,   warm: false },
  { x: 24, size: 4, dur: 16, delay: 8,   warm: true  },
  { x: 33, size: 2, dur: 20, delay: 2,   warm: true  },
  { x: 41, size: 3, dur: 15, delay: 11,  warm: false },
  { x: 52, size: 2, dur: 19, delay: 6,   warm: true  },
  { x: 60, size: 4, dur: 17, delay: 1,   warm: true  },
  { x: 68, size: 2, dur: 21, delay: 9,   warm: false },
  { x: 76, size: 3, dur: 14, delay: 5,   warm: true  },
  { x: 84, size: 2, dur: 18, delay: 12,  warm: true  },
  { x: 91, size: 3, dur: 16, delay: 3,   warm: false },
  { x: 47, size: 5, dur: 22, delay: 14,  warm: true  },
]

function HeroSection() {
  const videoRef = useRef<HTMLVideoElement>(null)

  const [activeTab, setActiveTab] = useState<string>('inicio')
  const [searchQuery, setSearchQuery] = useState('')
  const [isVideoPlaying, setIsVideoPlaying] = useState(true)
  const [isMuted, setIsMuted] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [active3dColor, setActive3dColor] = useState('#0D2147') // Classic Blue hex as initial color
  const [active3dView, setActive3dView] = useState('Frontal')

  const VIEW_PRESETS_KEYS = ['Frontal', 'Lateral', 'Superior', 'Atrás']

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 0.78
    }
    const handleOpenSearch = () => {
      setActiveTab('buscar')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('stencil2_open_search', handleOpenSearch)
    return () => window.removeEventListener('stencil2_open_search', handleOpenSearch)
  }, [])

  useEffect(() => {
    if (videoRef.current) {
      if (isVideoPlaying) {
        videoRef.current.play().catch((err) => console.log('Autoplay blocked or interrupted:', err))
      } else {
        videoRef.current.pause()
      }
    }
  }, [isVideoPlaying])

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted
    }
  }, [isMuted])

  const handleTabClick = (id: string) => {
    if (id === 'inicio') {
      setActiveTab('inicio')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (id === 'buscar') {
      setActiveTab('buscar')
    } else if (id === 'explorar') {
      setActiveTab('explorar')
    } else if (id === 'colecciones') {
      document.getElementById('collections-section')?.scrollIntoView({ behavior: 'smooth' })
    } else if (id === 'video') {
      if (activeTab !== 'video') {
        setActiveTab('video')
        setIsMuted(false)
        setIsVideoPlaying(true)
      } else {
        setIsVideoPlaying(!isVideoPlaying)
      }
    } else if (id === 'lista') {
      setDrawerOpen(true)
    } else if (id === 'grid') {
      document.getElementById('featured-grid')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleRightSidebarChevron = (direction: 'up' | 'down') => {
    if (activeTab === 'explorar') {
      const currentIndex = VIEW_PRESETS_KEYS.indexOf(active3dView)
      let nextIndex = currentIndex
      if (direction === 'up') {
        nextIndex = currentIndex === 0 ? VIEW_PRESETS_KEYS.length - 1 : currentIndex - 1
      } else {
        nextIndex = currentIndex === VIEW_PRESETS_KEYS.length - 1 ? 0 : currentIndex + 1
      }
      setActive3dView(VIEW_PRESETS_KEYS[nextIndex])
    } else {
      if (direction === 'down') {
        document.getElementById('collections-section')?.scrollIntoView({ behavior: 'smooth' })
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
  }

  return (
    <section className="w-full bg-black flex relative lg:overflow-hidden lg:flex-1 lg:min-h-0">

      {/* ── LEFT SIDEBAR — columna sólida negra ── */}
      <div
        className="hidden lg:flex flex-col items-center flex-shrink-0 bg-black z-30"
        style={{ width: '58px', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div style={{ height: '80px', flexShrink: 0 }} />
        <nav className="flex-1 flex flex-col items-center justify-center gap-6">
          {LEFT_NAV.map(({ id, Icon, label }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                onClick={() => handleTabClick(id)}
                title={label}
                className={`p-1.5 transition-all duration-200 focus:outline-none ${
                  isActive
                    ? 'text-[#C4822A] drop-shadow-[0_0_8px_rgba(196,130,42,0.5)] scale-110'
                    : 'text-white/25 hover:text-white/65'
                }`}
              >
                <Icon size={15} strokeWidth={1.3} />
              </button>
            )
          })}
        </nav>
        <div className="pb-5 flex flex-col items-center gap-3">
          <div style={{ width: '1px', height: '24px', background: 'rgba(255,255,255,0.07)' }} />
          <Image
            src="/images/logo-grenade-white.png" alt=""
            width={18} height={28}
            className="object-contain"
            style={{ height: '22px', width: 'auto', opacity: 0.18 }}
          />
        </div>
      </div>

      {/* ── VIDEO/INTERACTIVE CENTER ── */}
      <div className="w-full lg:flex-1 lg:min-h-0 relative overflow-hidden bg-black flex flex-col">
        {/* Render base ambient video (needed for home and video mode) */}
        {(activeTab === 'inicio' || activeTab === 'video') && (
          <div className="relative w-full overflow-hidden bg-black pt-20 pb-6 lg:pb-0 lg:absolute lg:inset-0 flex flex-col items-center justify-start lg:justify-center">
            {/* ── PANELES LATERALES: focos de estudio, partículas y texto vertical ── */}
            {(['left', 'right'] as const).map((side) => (
              <div
                key={side}
                className={`absolute inset-y-0 ${side === 'left' ? 'left-0' : 'right-0'} overflow-hidden pointer-events-none`}
                style={{ width: 'max(40px, calc((100% - (100vh - 150px) * 16 / 9) / 2 + 35px))' }}
              >
                {/* Foco de luz ámbar que se balancea */}
                <div
                  className={side === 'left' ? 'absolute inset-0 animate-spot-left' : 'absolute inset-0 animate-spot-right'}
                  style={{
                    background: side === 'left'
                      ? 'radial-gradient(ellipse 120% 70% at 0% 15%, rgba(232,170,90,0.28), transparent 65%)'
                      : 'radial-gradient(ellipse 120% 70% at 100% 85%, rgba(232,170,90,0.24), transparent 65%)',
                  }}
                />
                {/* Contraluz azul frío */}
                <div
                  className="absolute inset-0 animate-ambient-pulse"
                  style={{
                    background: side === 'left'
                      ? 'radial-gradient(ellipse 100% 50% at 0% 90%, rgba(90,150,230,0.16), transparent 70%)'
                      : 'radial-gradient(ellipse 100% 50% at 100% 10%, rgba(90,150,230,0.16), transparent 70%)',
                  }}
                />
                {/* Partículas doradas ascendiendo */}
                {HERO_PARTICLES.slice(side === 'left' ? 0 : 6, side === 'left' ? 6 : 12).map((p, i) => (
                  <span
                    key={i}
                    className="absolute rounded-full animate-float-particle"
                    style={{
                      left: `${15 + ((i * 37) % 70)}%`,
                      bottom: '-10px',
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      background: p.warm ? 'rgba(232,170,90,0.95)' : 'rgba(170,205,255,0.9)',
                      boxShadow: p.warm ? '0 0 10px 2px rgba(232,170,90,0.6)' : '0 0 10px 2px rgba(140,190,255,0.5)',
                      animationDuration: `${p.dur}s`,
                      animationDelay: `${p.delay}s`,
                    }}
                  />
                ))}
                {/* Texto editorial vertical en movimiento */}
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 overflow-hidden hidden lg:block">
                  <div className={`vertical-marquee ${side === 'right' ? 'vertical-marquee-reverse' : ''}`}>
                    {[0, 1].map((k) => (
                      <span key={k} className="font-code text-[9px] tracking-[0.6em] text-white/[0.14] uppercase whitespace-nowrap">
                        STENCIL2 · JOINING CULTURE · EST. 2007 · EDICIÓN LIMITADA ·&nbsp;
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}

            {/* ── VIDEO PRINCIPAL: completo, sin recortes ni zoom ── */}
            <motion.div
              className="relative mx-auto w-full max-w-full aspect-video lg:h-full lg:w-auto z-[2] flex items-center justify-center flex-shrink-0"
              initial={{ opacity: 0, scale: 1.03, filter: 'blur(12px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
              style={{
                // Solo los laterales se funden suavemente con los paneles; arriba y abajo intactos
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 5%, #000 95%, transparent 100%)',
                maskImage: 'linear-gradient(to right, transparent 0%, #000 5%, #000 95%, transparent 100%)',
              }}
            >
              <video
                ref={videoRef}
                autoPlay
                loop
                playsInline
                muted={isMuted}
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = 0.78
                }}
                onPlay={(e) => {
                  e.currentTarget.playbackRate = 0.78
                }}
                className="w-full h-full object-contain select-none block"
                style={{ filter: 'contrast(1.04) saturate(1.06)' }}
              >
                <source src="/videos/hero-video.mp4" type="video/mp4" />
              </video>

              {/* Barrido de luz cinemático */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 w-1/3 animate-cinematic-sweep"
                  style={{
                    background: 'linear-gradient(100deg, transparent 0%, rgba(255,220,170,0.16) 50%, transparent 100%)',
                    mixBlendMode: 'screen',
                  }}
                />
              </div>
            </motion.div>

            {/* Fundido inferior muy ligero hacia la barra de Pagos/Garantía */}
            <div
              className="absolute inset-x-0 bottom-0 h-14 pointer-events-none z-[3]"
              style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)' }}
            />


            {/* Desktop CTA */}
            {activeTab === 'inicio' && (
              <motion.div
                className="absolute bottom-6 left-6 md:bottom-8 md:left-8 z-10 hidden lg:flex flex-col gap-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.5 }}
              >
                <span className="font-code text-[8px] tracking-[0.38em] text-white/50 uppercase">
                  JOINING CULTURE
                </span>
                <Link
                  href="/tienda"
                  className="inline-flex items-center gap-2 font-code text-[10px] tracking-[0.22em] text-white/70 hover:text-white transition-colors uppercase group"
                >
                  VER COLECCIÓN
                  <ArrowRight size={10} strokeWidth={2} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </motion.div>
            )}

            {/* Mobile CTA */}
            {activeTab === 'inicio' && (
              <div className="mt-4 sm:mt-6 flex flex-col items-center gap-2 z-10 lg:hidden flex-shrink-0">
                <span className="font-code text-[8px] tracking-[0.35em] text-white/40 uppercase">
                  JOINING CULTURE
                </span>
                <Link
                  href="/tienda"
                  className="inline-flex items-center gap-2 font-code text-[10px] tracking-[0.22em] text-white/80 border border-white/20 bg-black/40 backdrop-blur-sm px-6 py-2 uppercase hover:text-white hover:border-white/50 transition-colors group rounded-sm"
                >
                  VER COLECCIÓN
                  <ArrowRight size={10} strokeWidth={2} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            )}

            {/* Custom video mode controls overlay */}
            {activeTab === 'video' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px] z-10 flex flex-col justify-between p-6 md:p-8 animate-fade-in"
              >
                {/* Top Status */}
                <div className="flex items-center justify-between pointer-events-auto">
                  <span className="font-code text-[8px] tracking-[0.35em] text-white/50 uppercase">
                    CAMPAÑA DE VIDEO EN REPRODUCCIÓN
                  </span>
                  <button
                    onClick={() => setActiveTab('inicio')}
                    className="bg-black/50 border border-white/10 hover:border-white/30 text-white/60 hover:text-white transition-all p-1.5 rounded-sm focus:outline-none"
                    title="Cerrar Controles"
                  >
                    <X size={12} />
                  </button>
                </div>

                {/* Center Play/Pause Big Button */}
                <div className="flex-1 flex items-center justify-center pointer-events-auto">
                  <button
                    onClick={() => setIsVideoPlaying(!isVideoPlaying)}
                    className="w-14 h-14 rounded-full border border-white/20 bg-black/55 text-white hover:scale-105 hover:bg-black/70 transition-all flex items-center justify-center shadow-lg focus:outline-none"
                  >
                    {isVideoPlaying ? <Pause size={20} className="fill-white" /> : <Play size={20} className="fill-white translate-x-0.5" />}
                  </button>
                </div>

                {/* Bottom Controls */}
                <div className="flex items-center justify-between pointer-events-auto">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsMuted(!isMuted)}
                      className="bg-black/50 border border-white/10 hover:border-white/30 text-white p-2 rounded-sm flex items-center justify-center transition-all focus:outline-none"
                      title={isMuted ? 'Activar Sonido' : 'Silenciar'}
                    >
                      {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                    <span className="font-code text-[9px] tracking-wider text-white/70">
                      {isMuted ? 'SONIDO DESACTIVADO' : 'SONIDO ACTIVADO'}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setIsMuted(true)
                      setActiveTab('inicio')
                    }}
                    className="font-code text-[8px] tracking-widest text-white/50 hover:text-white border border-white/15 px-3 py-1.5 hover:border-white/40 rounded-sm transition-all focus:outline-none"
                  >
                    SALIR DE CAMPAÑA
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* ── SEARCH OVERLAY ── */}
        {activeTab === 'buscar' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-20 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-6 md:p-8"
          >
            {/* Close Button */}
            <button
              onClick={() => setActiveTab('inicio')}
              className="absolute top-6 right-6 text-white/40 hover:text-white transition-colors p-2 focus:outline-none"
              title="Cerrar búsqueda"
            >
              <X size={20} strokeWidth={1.5} />
            </button>

            <div className="w-full max-w-2xl text-left">
              <div className="flex items-center justify-between mb-3">
                <span className="font-code text-[8px] tracking-[0.4em] text-[#C4822A] uppercase block font-bold">
                  BÚSQUEDA EN EL CATÁLOGO OFICIAL
                </span>
                <span className="font-code text-[8px] tracking-wider text-white/30 uppercase">
                  STENCIL2 · 4 MODELOS
                </span>
              </div>

              <div className="relative border-b border-white/20 pb-2.5 flex items-center">
                <Search size={18} className="text-white/40 mr-3 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="ESCRIBE PARA BUSCAR (EJ. FLERSY - SOIRES NAES, TROPICAL, WAYFARER)..."
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none text-white font-code text-sm md:text-base tracking-widest focus:outline-none w-full uppercase placeholder:text-white/25"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-white/40 hover:text-white p-1 focus:outline-none ml-2"
                    title="Borrar búsqueda"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Results & Quick Discovery Container */}
              <div className="mt-6 max-h-[55vh] overflow-y-auto pr-2 custom-scrollbar">
                {searchQuery ? (
                  (() => {
                    const qNormalized = searchQuery
                      .toLowerCase()
                      .normalize('NFD')
                      .replace(/[\u0300-\u036f]/g, '')
                      .replace(/[-_]/g, ' ')
                      .trim()
                    const qWords = qNormalized.split(/\s+/).filter(Boolean)

                    const filtered = PRODUCTS.filter((p) => {
                      const name = p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_]/g, ' ')
                      const code = p.code.toLowerCase().replace(/[-_]/g, ' ')
                      const model = p.model.toLowerCase()
                      const slug = p.slug.toLowerCase().replace(/[-_]/g, ' ')
                      const material = (p.material || '').toLowerCase()
                      const colors = p.colors.map((c) => c.label.toLowerCase()).join(' ')
                      const aliases = (MODEL_ALIASES[p.id] || []).join(' ').toLowerCase()

                      const searchable = `${name} ${code} ${model} ${slug} ${material} ${colors} ${aliases}`
                      return qWords.every((word) => searchable.includes(word))
                    })

                    if (filtered.length > 0) {
                      return (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-[9px] font-code text-white/40 uppercase">
                            <span>{filtered.length} {filtered.length === 1 ? 'MODELO ENCONTRADO' : 'MODELOS ENCONTRADOS'}</span>
                            <span className="text-[#C4822A]">COLECCIÓN OFICIAL</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {filtered.map((p) => (
                              <Link
                                key={p.id}
                                href={`/producto/${p.slug}`}
                                className="flex items-center gap-3.5 bg-white/[0.03] border border-white/[0.08] hover:border-[#C4822A]/50 p-3 rounded-xl hover:bg-white/[0.06] transition-all group"
                              >
                                <div className="relative w-16 h-16 bg-[#121212] rounded-lg overflow-hidden flex items-center justify-center p-2 flex-shrink-0 border border-white/[0.05]">
                                  <Image
                                    src={p.image}
                                    alt={p.name}
                                    fill
                                    className="object-contain p-1 group-hover:scale-110 transition-transform duration-300"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <span className="font-code text-[8px] tracking-wider text-[#C4822A] uppercase font-bold">
                                      {p.model}
                                    </span>
                                    <span className="text-white/20 text-[8px]">·</span>
                                    <span className="font-code text-[8px] tracking-wider text-white/40 uppercase truncate">
                                      {p.code}
                                    </span>
                                  </div>
                                  <h4 className="font-code text-xs tracking-wider text-white uppercase font-bold truncate group-hover:text-white transition-colors">
                                    {p.name}
                                  </h4>
                                  <div className="flex items-center justify-between mt-1.5">
                                    <span className="font-bebas text-base text-white/90 tracking-wide">
                                      {p.price.toFixed(2)} EUR
                                    </span>
                                    <span className="font-code text-[8px] text-white/30 uppercase group-hover:text-white group-hover:translate-x-0.5 transition-all">
                                      VER MODELO →
                                    </span>
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )
                    } else {
                      return (
                        <div className="text-center py-8 space-y-4">
                          <p className="font-code text-xs text-white/40 uppercase">
                            No se encontraron resultados para &quot;{searchQuery}&quot;
                          </p>
                          <p className="font-code text-[9px] text-[#C4822A] uppercase tracking-wider">
                            PRUEBA A BUSCAR POR NUESTROS MODELOS DISPONIBLES:
                          </p>
                          <div className="flex flex-wrap gap-2 justify-center pt-1">
                            {POPULAR_SEARCH_MODELS.map(({ label, query }) => (
                              <button
                                key={label}
                                onClick={() => setSearchQuery(query)}
                                className="font-code text-[9px] tracking-widest px-3.5 py-2 border border-white/15 rounded-full text-white/70 hover:text-white hover:border-[#C4822A] hover:bg-white/[0.05] transition-all uppercase"
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    }
                  })()
                ) : (
                  /* Initial State: Popular searches & Quick models catalog */
                  <div className="space-y-6">
                    {/* Model Pills */}
                    <div>
                      <p className="font-code text-[9px] tracking-[0.25em] text-white/40 uppercase mb-3">
                        BÚSQUEDAS POPULARES · MODELOS
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {POPULAR_SEARCH_MODELS.map(({ label, query }) => (
                          <button
                            key={label}
                            onClick={() => setSearchQuery(query)}
                            className="font-code text-[9px] tracking-widest px-4 py-2 border border-white/10 rounded-full text-white/60 hover:text-white hover:border-[#C4822A]/60 hover:bg-[#C4822A]/10 transition-all bg-white/[0.01] focus:outline-none uppercase"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Styles Pills */}
                    <div>
                      <p className="font-code text-[9px] tracking-[0.25em] text-white/30 uppercase mb-3">
                        FILTRAR POR ESTILO
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {POPULAR_SEARCH_STYLES.map(({ label, query }) => (
                          <button
                            key={label}
                            onClick={() => setSearchQuery(query)}
                            className="font-code text-[9px] tracking-widest px-3.5 py-1.5 border border-white/10 rounded-full text-white/40 hover:text-white hover:border-white/30 transition-all bg-white/[0.01] focus:outline-none uppercase"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Catalog Overview */}
                    <div className="pt-2 border-t border-white/[0.06]">
                      <p className="font-code text-[9px] tracking-[0.25em] text-[#C4822A] uppercase mb-3 font-semibold">
                        CATÁLOGO ACTUAL EN LA WEB ({PRODUCTS.length} MODELOS)
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {PRODUCTS.map((p) => (
                          <Link
                            key={p.id}
                            href={`/producto/${p.slug}`}
                            className="flex items-center gap-3 bg-white/[0.02] border border-white/[0.06] hover:border-white/20 p-2.5 rounded-lg hover:bg-white/[0.04] transition-all group"
                          >
                            <div className="relative w-12 h-12 bg-black/60 rounded-md overflow-hidden flex items-center justify-center p-1 flex-shrink-0">
                              <Image
                                src={p.image}
                                alt={p.name}
                                fill
                                className="object-contain p-0.5 group-hover:scale-110 transition-transform"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-code text-[8px] text-[#C4822A] tracking-wider uppercase leading-none mb-1">
                                {p.model}
                              </p>
                              <h5 className="font-code text-[10px] text-white font-bold tracking-wide uppercase truncate leading-tight">
                                {p.name}
                              </h5>
                              <p className="font-code text-[8px] text-white/40 uppercase mt-0.5">
                                {p.code}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── 3D VISOR OVERLAY ── */}
        {activeTab === 'explorar' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-20 bg-[#080808] flex flex-col justify-between"
          >
            {/* Visor 3D */}
            <div className="absolute inset-0">
              <Viewer3D activeColor={active3dColor} activeView={active3dView} hideControls={true} />
            </div>

            {/* Close button (Moved below Viewer3D toolbar) */}
            <button
              onClick={() => setActiveTab('inicio')}
              className="absolute top-16 right-4 text-white/60 hover:text-white bg-black/60 border border-white/10 hover:border-white/40 transition-all p-2 z-30 rounded-sm focus:outline-none"
              title="Cerrar Explorador 3D"
            >
              <X size={16} strokeWidth={2} />
            </button>

            {/* Frame color customizer in 3D mode */}
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 md:bottom-6 md:left-6 md:translate-x-0 z-30 flex items-center gap-3.5 bg-black/60 backdrop-blur-md px-5 py-3.5 border border-white/10 rounded-lg">
              <span className="font-code text-[8px] tracking-widest text-white/40 uppercase">COLOR:</span>
              <div className="flex gap-2">
                {FRAME_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    title={c.label}
                    onClick={() => setActive3dColor(c.hex)}
                    style={{ backgroundColor: c.hex }}
                    className={`w-5 h-5 rounded-full border transition-all duration-200 focus:outline-none ${
                      active3dColor === c.hex
                        ? 'border-white scale-110 shadow-[0_0_8px_rgba(255,255,255,0.4)]'
                        : 'border-white/15 hover:border-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* ── RIGHT SIDEBAR — columna sólida negra ── */}
      <div
        className="hidden lg:flex flex-col items-center flex-shrink-0 bg-black z-30"
        style={{ width: '58px', borderLeft: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div style={{ height: '80px', flexShrink: 0 }} />

        {/* Plus / Dynamic Info */}
        <button
          onClick={() => {
            if (activeTab === 'explorar') {
              setActive3dView('Frontal')
              setActive3dColor('#0D2147')
            } else {
              setIsMuted(!isMuted)
            }
          }}
          className="mt-3 mb-1 text-white/30 hover:text-white transition-colors p-1.5 focus:outline-none"
          title={activeTab === 'explorar' ? 'Resetear Modelo 3D' : (isMuted ? 'Activar Sonido' : 'Silenciar')}
        >
          <Plus size={15} strokeWidth={1.3} />
        </button>

        {/* Scroll track */}
        <div className="flex-1 flex flex-col items-center justify-center gap-2">
          <button
            onClick={() => handleRightSidebarChevron('up')}
            className="text-white/25 hover:text-white/60 transition-colors p-1 focus:outline-none"
            title={activeTab === 'explorar' ? 'Cámara Anterior' : 'Subir'}
          >
            <ChevronUp size={13} strokeWidth={1.5} />
          </button>
          
          <button
            onClick={() => handleRightSidebarChevron('down')}
            className="text-white/25 hover:text-white/60 transition-colors p-1 focus:outline-none"
            title={activeTab === 'explorar' ? 'Siguiente Cámara' : 'Bajar'}
          >
            <ChevronDown size={13} strokeWidth={1.5} />
          </button>
        </div>

        {/* Bottom arrows */}
        <div className="pb-5 flex flex-col items-center gap-0.5">
          <div style={{ width: '1px', height: '24px', background: 'rgba(255,255,255,0.07)', marginBottom: '8px' }} />
          <button
            onClick={() => handleRightSidebarChevron('up')}
            className="text-white/20 hover:text-white/45 transition-colors p-0.5 focus:outline-none"
          >
            <ChevronUp size={11} strokeWidth={1.3} />
          </button>
          <button
            onClick={() => handleRightSidebarChevron('down')}
            className="text-white/20 hover:text-white/45 transition-colors p-0.5 focus:outline-none"
          >
            <ChevronDown size={11} strokeWidth={1.3} />
          </button>
        </div>
      </div>

      {/* ── LEFT DRAWER MENU ── */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            {/* Backdrop Blur Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black z-45 backdrop-blur-sm cursor-pointer"
            />

            {/* Drawer Content */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 bottom-0 w-[320px] bg-black z-50 border-r border-white/[0.08] shadow-2xl flex flex-col justify-between p-8"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <Link href="/" onClick={() => setDrawerOpen(false)} className="flex items-center">
                  <Image
                    src="/images/logo-grenade-white.png"
                    alt="STENCIL2"
                    width={24}
                    height={38}
                    className="h-10 w-auto object-contain"
                  />
                </Link>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="w-8 h-8 rounded-full border border-white/10 hover:border-white/20 text-white/50 hover:text-white flex items-center justify-center transition-colors focus:outline-none"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Navigation Links */}
              <div className="flex-1 flex flex-col justify-center gap-7 my-12 text-left">
                <span className="font-code text-[8px] tracking-[0.35em] text-[#C4822A] uppercase">CATEGORÍAS</span>
                <nav className="flex flex-col gap-5">
                  <Link
                    href="/tienda"
                    onClick={() => setDrawerOpen(false)}
                    className="font-bebas text-3xl tracking-wide text-white hover:text-[#C4822A] hover:pl-2 transition-all duration-300"
                  >
                    CATÁLOGO COMPLETO
                  </Link>
                  <Link
                    href="/tienda"
                    onClick={() => setDrawerOpen(false)}
                    className="font-bebas text-3xl tracking-wide text-white hover:text-[#C4822A] hover:pl-2 transition-all duration-300"
                  >
                    COLECCIÓN UNISEX
                  </Link>
                  <Link
                    href="/#coleccion"
                    onClick={() => setDrawerOpen(false)}
                    className="font-bebas text-3xl tracking-wide text-white hover:text-[#C4822A] hover:pl-2 transition-all duration-300"
                  >
                    EDICIÓN LIMITADA
                  </Link>
                </nav>

                <div className="h-px bg-white/[0.08] my-2" />

                <span className="font-code text-[8px] tracking-[0.35em] text-white/30 uppercase">INFORMACIÓN</span>
                <nav className="flex flex-col gap-3 font-code text-[10px] tracking-widest text-white/50">
                  <Link href="/nosotros" onClick={() => setDrawerOpen(false)} className="hover:text-white transition-colors">
                    SOBRE NOSOTROS
                  </Link>
                  <Link href="/contacto" onClick={() => setDrawerOpen(false)} className="hover:text-white transition-colors">
                    SOPORTE Y CONTACTO
                  </Link>
                  <Link href="/faq" onClick={() => setDrawerOpen(false)} className="hover:text-white transition-colors">
                    PREGUNTAS FRECUENTES (FAQ)
                  </Link>
                </nav>
              </div>

              {/* Footer / Account */}
              <div className="border-t border-white/[0.08] pt-6 flex flex-col gap-5 text-left">
                <div className="flex justify-between items-center">
                  <Link
                    href="/cuenta"
                    onClick={() => setDrawerOpen(false)}
                    className="font-code text-[10px] tracking-wider text-white hover:text-[#C4822A] transition-colors"
                  >
                    MI CUENTA
                  </Link>
                  <Link
                    href="/carrito"
                    onClick={() => setDrawerOpen(false)}
                    className="font-code text-[10px] tracking-wider text-white hover:text-[#C4822A] transition-colors"
                  >
                    CARRITO
                  </Link>
                </div>
                <div className="flex gap-4">
                  {[
                    { name: 'instagram', url: 'https://www.instagram.com/stencil2' },
                    { name: 'tiktok', url: 'https://www.tiktok.com/@stencil.2' },
                    { name: 'facebook', url: 'https://www.facebook.com/stencil2' }
                  ].map((social) => (
                    <a
                      key={social.name}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-code text-[9px] tracking-widest text-white/30 hover:text-white transition-colors uppercase"
                    >
                      {social.name}
                    </a>
                  ))}
                </div>
                <p className="font-code text-[8px] text-white/20 tracking-wider">
                  © 2026 STENCIL2 · JOINING CULTURE
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </section>
  )
}

/* ─── TRUST BADGES ────────────────────────────────────────────────── */

const TRUST_BORDER = [
  'border-r border-white/[0.052]',
  '',
]

function TrustBadgesBar() {
  return (
    <div className="bg-[#0b0b0b] border-t border-b border-white/[0.08] flex-shrink-0 z-20 shadow-[0_-10px_25px_rgba(0,0,0,0.6)]">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="flex">
          {TRUST_BADGES.map(({ Icon, title, desc }, i) => (
            <div
              key={title}
              className={`flex items-center justify-center gap-3.5 sm:gap-5 py-5 sm:py-5.5 px-4 lg:px-8 w-1/2 ${TRUST_BORDER[i]}`}
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/[0.03] border border-white/[0.08] flex items-center justify-center flex-shrink-0 text-[#C4822A]">
                <Icon size={20} strokeWidth={1.5} />
              </div>
              <div>
                <p className="font-code text-[11px] sm:text-[12px] tracking-[0.16em] text-white uppercase font-medium leading-tight mb-1">
                  {title}
                </p>
                <p className="font-code text-[9.5px] sm:text-[10.5px] text-white/45 tracking-wide leading-tight">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─── COLLECTIONS ─────────────────────────────────────────────────── */

function CollectionsSection() {
  const [galleryProduct, setGalleryProduct] = useState<{
    id: string; name: string; letter: string; code: string; image: string; images: string[]
  } | null>(null)
  const [addedId, setAddedId] = useState<string | null>(null)
  const [soldOutFlashId, setSoldOutFlashId] = useState<string | null>(null)
  const flashSoldOut = (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    e.stopPropagation()
    setSoldOutFlashId(id)
    setTimeout(() => setSoldOutFlashId((cur) => (cur === id ? null : cur)), 1800)
  }
  const { addToCart } = useCart()
  const router = useRouter()

  useEffect(() => {
    if (galleryProduct) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [galleryProduct])

  const handleQuickAddCollection = (e: React.MouseEvent, p: typeof COLLECTION_PRODUCTS[0]) => {
    e.preventDefault()
    e.stopPropagation()
    const product = PRODUCTS.find((pr) => pr.id === p.id)
    const numericPrice = parseFloat(p.price.replace(/[^0-9.]/g, '')) || 44.90
    addToCart({
      id: p.id,
      code: product?.code ?? '',
      name: product?.name ?? p.name,
      slug: p.id,
      price: numericPrice,
      image: product?.image ?? '',
      model: product?.model ?? 'wayfarer',
      color: product?.frameColor ?? '#1a1a1a',
      colorLabel: product?.colors[0]?.label ?? 'Estándar',
    }, 1)
    setAddedId(p.id)
    setTimeout(() => setAddedId(null), 1800)
  }

  return (
    <section id="collections-section" className="bg-black pt-10 pb-14">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">

        <div id="featured-grid" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">

          {/* Editorial banner animado (Column 1, spans both rows on large screens) */}
          <EditorialHeroBanner />


          {/* Header row (spans columns 2 to 5, Row 1 on large screens) */}
          <div className="sm:col-span-2 xl:col-span-4 xl:row-start-1 xl:col-start-2 flex items-center justify-between pb-3 mt-1 mb-2 xl:mb-0">
            <h3 className="font-code text-[10px] tracking-[0.28em] text-white/42 uppercase">
              COLECCIONES DESTACADAS
            </h3>
            <div className="flex items-center gap-2">
              <button className="w-8 h-8 rounded-full border border-white/[0.08] flex items-center justify-center text-white/25 hover:text-white hover:border-white/25 transition-all">
                <ChevronLeft size={14} strokeWidth={1.8} />
              </button>
              <button className="w-8 h-8 rounded-full border border-white/[0.08] flex items-center justify-center text-white/25 hover:text-white hover:border-white/25 transition-all">
                <ChevronRight size={14} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {/* Product cards (sits automatically in columns 2 to 5, Row 2) */}
          {COLLECTION_PRODUCTS.map((p) => {
            const product = PRODUCTS.find((pr) => pr.id === p.id)
            const mainImage = product?.image ?? ''
            const galleryImages = product?.gallery ?? (mainImage ? [mainImage] : [])
            const secondaryImage = galleryImages.find((img, idx) => idx > 0 && !img.endsWith('.mp4')) || ''
            const letter = product?.letter ?? ''
            const code = product?.code ?? ''
            const isThisAdded = addedId === p.id
            const compareAtPrice = product?.compareAtPrice
            const savings = getSavingsPercent(parseFloat(p.price), compareAtPrice)
            const soldOut = !!product?.soldOut
            return (
              <Link
                key={p.id}
                href={`/producto/${product?.slug || p.id}`}
                style={{ background: p.bgColor }}
                className="relative z-10 flex flex-col text-left overflow-hidden rounded-2xl transition-all duration-300 ease-out transform hover:scale-[1.08] hover:z-30 aspect-[3/4] sm:aspect-auto sm:h-[460px] group border border-white/[0.06] hover:border-white/30 hover:shadow-[0_20px_50px_rgba(0,0,0,0.85)]"
              >
                {p.isNew && (
                  <span
                    className="absolute top-3 left-3 font-code text-[8px] tracking-[0.12em] uppercase px-2 py-1 z-30 font-bold"
                    style={{ background: '#CC0000', color: '#fff', borderRadius: '2px' }}
                  >
                    NUEVO
                  </span>
                )}

                {/* 1. Cabecera: Nombre y subtítulo a la izquierda, acciones a la derecha */}
                <div className="relative z-20 pt-3.5 px-3.5 pb-1 flex items-start justify-between gap-2">
                  <div className="flex flex-col min-w-0 flex-1 pr-1">
                    <span className="font-sans text-[10.5px] sm:text-[11.5px] font-bold tracking-tight sm:tracking-normal text-white uppercase leading-tight line-clamp-2 drop-shadow-md" title={p.name}>
                      {p.name}
                    </span>
                    {(p.subtitle || product?.subtitle) && (
                      <span className="font-sans text-[8px] sm:text-[8.5px] font-medium tracking-wide text-[#00E575] leading-tight mt-0.5 truncate drop-shadow-md">
                        {p.subtitle || product?.subtitle}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <FavoriteButton slug={product?.slug || p.id} />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        router.push(`/producto/${product?.slug || p.id}`)
                      }}
                      title="Ver en 360°"
                      aria-label={`Ver ${product?.name ?? p.name} en 360°`}
                      className="w-7 h-7 rounded-full border border-white/20 bg-black/40 text-white/70 hover:text-white hover:border-white/50 flex items-center justify-center flex-shrink-0 transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.29 7 12 12 20.71 7"></polyline><line x1="12" y1="22" x2="12" y2="12"></line></svg>
                    </button>
                    <ShareButton
                      title={`${product?.name ?? p.name} — STENCIL2`}
                      url={`${typeof window !== 'undefined' ? window.location.origin : ''}/producto/${product?.slug || p.id}`}
                      menuPlacement="down"
                    />
                  </div>
                </div>

                {/* 2. Promo row: Ahorro y botón de ampliar en flujo natural (¡NUNCA colisiona!) */}
                <div className="relative z-20 px-3.5 pt-1.5 pb-0.5 flex items-center justify-between">
                  <span />
                  <div className="w-6 h-6 rounded-full bg-black/40 border border-white/20 text-white/70 flex items-center justify-center pointer-events-none">
                    <Maximize2 size={10} strokeWidth={2} />
                  </div>
                </div>

                {/* 3. Área central de imagen */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    if (soldOut) {
                      flashSoldOut(e, p.id)
                      return
                    }
                    setGalleryProduct({
                      id: p.id,
                      name: product?.name ?? p.name,
                      letter,
                      code,
                      image: mainImage,
                      images: galleryImages,
                    })
                  }}
                  className={`group/img relative flex-1 min-h-[190px] w-full overflow-hidden ${soldOut ? 'cursor-not-allowed' : 'cursor-zoom-in'}`}
                  style={{ background: p.bgColor }}
                >
                  <div className={`absolute inset-0 transition-all duration-500 ease-out group-hover:scale-115 ${soldOut ? 'blur-[1.5px] opacity-70 saturate-50' : ''}`}>
                    {mainImage && (
                      <Image
                        src={mainImage}
                        alt={product?.name ?? p.name}
                        fill
                        className={`object-contain p-4 transition-opacity duration-500 ease-in-out ${
                          secondaryImage ? 'opacity-100 group-hover:opacity-0' : 'opacity-100'
                        }`}
                        sizes="400px"
                      />
                    )}
                    {secondaryImage && (
                      <Image
                        src={secondaryImage}
                        alt={`${product?.name ?? p.name} — vista alternativa`}
                        fill
                        className="object-contain p-4 transition-opacity duration-500 ease-in-out opacity-0 group-hover:opacity-100"
                        sizes="400px"
                      />
                    )}
                  </div>
                  {soldOut && (
                    <div
                      className={`absolute inset-0 z-10 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
                        soldOutFlashId === p.id ? 'opacity-100' : 'opacity-0 group-hover/img:opacity-100'
                      }`}
                    >
                      <span className="font-code text-[11px] font-bold tracking-[0.28em] text-white uppercase border border-white/40 bg-black/70 backdrop-blur-sm rounded-sm px-4 py-2">
                        Agotadas
                      </span>
                    </div>
                  )}
                </div>

                {/* 4. Pie: precio con IVA y botones en la misma fila; envío a todo el ancho */}
                <div
                  style={{ background: p.bgColor }}
                  className="relative z-10 flex flex-col gap-2.5 w-full px-4 pb-4 pt-3 border-t border-white/[0.04]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                      {compareAtPrice && (
                        <span className="font-code text-xs text-white/50 line-through decoration-[#CC0000] decoration-[1.5px] whitespace-nowrap">
                          {compareAtPrice.toFixed(2).replace('.', ',')}€
                        </span>
                      )}
                      <p className="font-bebas text-2xl tracking-wide text-white leading-none">
                        {p.price.includes('€') ? p.price : `${p.price}€`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={(e) => (soldOut ? flashSoldOut(e, p.id) : handleQuickAddCollection(e, p))}
                        title={soldOut ? 'Agotadas' : 'Añadir al carrito'}
                        aria-label={soldOut ? 'Agotadas' : 'Añadir al carrito'}
                        aria-disabled={soldOut}
                        className={`w-10 h-10 rounded-sm border flex items-center justify-center transition-colors duration-300 ${
                          soldOut
                            ? 'border-white/15 text-white/30 cursor-not-allowed'
                            : isThisAdded
                            ? 'border-[#2c5c2c] text-white'
                            : 'border-white/30 text-white/80 hover:border-white hover:text-white'
                        }`}
                      >
                        {isThisAdded ? <Check size={14} strokeWidth={2.5} /> : <ShoppingBag size={14} strokeWidth={1.6} />}
                      </button>
                      {soldOut ? (
                        <button
                          type="button"
                          onClick={(e) => flashSoldOut(e, p.id)}
                          aria-disabled
                          className="group/buy relative inline-flex items-center justify-center h-10 px-3 min-w-[104px] rounded-sm bg-black border border-white/20 text-white/50 font-code text-[9px] font-bold tracking-[0.14em] uppercase cursor-not-allowed transition-colors duration-300 hover:border-white/40 hover:text-white"
                        >
                          <span className={`transition-opacity duration-200 ${soldOutFlashId === p.id ? 'opacity-0' : 'group-hover/buy:opacity-0'}`}>COMPRAR</span>
                          <span className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${soldOutFlashId === p.id ? 'opacity-100' : 'opacity-0 group-hover/buy:opacity-100'}`}>AGOTADAS</span>
                        </button>
                      ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          handleQuickAddCollection(e, p)
                          router.push('/carrito')
                        }}
                        className="inline-flex items-center gap-1.5 h-10 px-3 rounded-sm bg-black border border-white/40 text-white font-code text-[9px] font-bold tracking-[0.14em] uppercase transition-colors duration-300 group-hover:bg-white group-hover:text-black group-hover:border-white"
                      >
                        COMPRAR
                        <ArrowRight size={12} strokeWidth={2.2} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                      </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <p className="font-code text-[9px] tracking-wider text-white/50 leading-snug">IVA incluido</p>
                      <p className="font-code text-[9px] tracking-wider text-[#00E575] font-bold leading-snug">Envío gratis</p>
                    </div>
                    <span className="font-code text-[8px] font-medium tracking-[0.2em] text-white uppercase border border-white/30 bg-white/[0.06] rounded-full px-2.5 py-1 leading-none shadow-sm">
                      Unisex
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}

        </div>
      </div>

      {/* Lightbox premium — galería completa del modelo seleccionado */}
      {galleryProduct && (
        <ProductGallery
          images={galleryProduct.images}
          productName={galleryProduct.name}
          productCode={galleryProduct.code}
          letter={galleryProduct.letter}
          initialIndex={0}
          open={galleryProduct !== null}
          onClose={() => setGalleryProduct(null)}
        />
      )}
    </section>
  )
}

/* ─── ROOT ────────────────────────────────────────────────────────── */

export default function HomePage() {
  return (
    <div className="bg-black min-h-screen">
      <IntroAnimation />
      <Navbar />

      {/* 1. Hero 3D Video & Trust Badges */}
      <div className="flex flex-col w-full lg:h-screen lg:h-[100dvh] lg:min-h-[600px] lg:overflow-hidden lg:justify-between">
        <HeroSection />
        <TrustBadgesBar />
      </div>

      {/* 2. Banner Editorial 1: IBZEN Vacaciones Por Siempre */}
      <EditorialBanner
        imageSrc="/images/ibzen1.1.png"
        alt="Nueva Colección S2 — Vacaciones Por Siempre"
        href="/producto/ibzen-soires-naes"
        priority
      />

      {/* 3. Colecciones Destacadas (4 gafas en grid 2x2 móvil / 4 columnas desktop) */}
      <CollectionsSection />

      {/* 4. Banner Editorial 2: FLERSY Diseñadas para el Asfalto */}
      <EditorialBanner
        imageSrc="/images/FLERSY1.2.png"
        alt="FLERSY - SOIRES NAES — Diseñadas para el asfalto"
        href="/producto/flersy-soires-naes"
        focusY="45%"
      />

      {/* 5. Banner Editorial 3: BLACKEYE UTK */}
      <EditorialBanner
        imageSrc="/images/B.BOY1.1.png"
        alt="BLACKEYE - UTK — Lentes UV400 Protección Total"
        href="/producto/blackeye-utk"
      />

      {/* 6. Banner Editorial 4: RUBEN FREERIDE Vacaciones Por Siempre */}
      <EditorialBanner
        imageSrc="/images/green1.jpg"
        alt="RUBEN FREERIDE — Vacaciones Por Siempre"
        href="/producto/ruben-smoke-tropical"
        focusY="30%"
      />

      {/* 7. Models Hero Section (con ibzen1.2.png, green2.jpg, green1.jpg y catálogo de modelos) */}
      <ModelsHeroSection />

      {/* 7. Estándares de calidad */}
      <CraftsmanshipSection />

      {/* 8. Footer */}
      <Footer />
    </div>
  )
}
