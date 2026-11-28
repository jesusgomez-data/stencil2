'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'

export default function EditorialHeroBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl sm:col-span-2 xl:col-span-1 xl:row-span-2 xl:h-auto h-[390px] aspect-[3/4] sm:aspect-auto border border-white/[0.055] hover:border-white/20 group flex flex-col justify-end items-center sm:items-start p-6 md:p-8 pb-7 sm:pb-8 z-10 select-none transition-colors duration-500 bg-black">
      {/* Video de la campaña */}
      <div className="absolute inset-0 overflow-hidden z-0">
        <video
          src="/images/VideoJoing.mp4"
          poster="/images/JOINING.jpg"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="w-full h-full object-cover object-center opacity-[0.85] group-hover:opacity-100 group-hover:scale-[1.03] transition-[opacity,transform] duration-700"
        />
      </div>

      {/* Gradientes oscuros para asegurar la legibilidad del texto */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.05) 30%, rgba(0,0,0,0.5) 65%, rgba(0,0,0,0.95) 100%)',
        }}
      />

      {/* Texto superior y cuadro de descuento -30% con animación y transparencia */}
      <div className="relative z-10 text-center sm:text-left mb-5 flex flex-col items-center sm:items-start">
        <p className="font-code text-[8px] tracking-[0.35em] text-white/50 uppercase mb-3 text-center sm:text-left">
          NUEVA COLECCIÓN
        </p>
        <motion.div
          className="inline-block bg-black/60 backdrop-blur-md border border-white/15 px-3.5 py-2.5 shadow-xl select-none"
          initial={{ opacity: 0, scale: 0.96, y: 6 }}
          animate={{
            opacity: [0, 1, 1, 0, 0],
            scale: [0.96, 1, 1, 0.96, 0.96],
            y: [6, 0, 0, 6, 6],
          }}
          transition={{
            duration: 8.8,
            times: [0, 0.045, 0.614, 0.659, 1],
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <p className="font-sans text-[15px] sm:text-[16px] font-extrabold leading-[1.15] text-white uppercase tracking-tight drop-shadow-sm text-center sm:text-left">
            -30%
            <br />
            DEL 23 AL 30
            <br />
            DE NOVIEMBRE
          </p>
        </motion.div>
      </div>

      {/* CTA */}
      <div className="relative z-10 text-center sm:text-left flex justify-center sm:justify-start">
        <Link
          href="/tienda"
          className="group/cta inline-flex items-center font-code text-[9px] tracking-widest text-white/60 hover:text-white transition-all uppercase"
        >
          <span className="border-b border-white/25 group-hover/cta:border-white pb-1 mr-3 transition-colors">
            VER COLECCIÓN
          </span>
          <ArrowRight
            size={10}
            strokeWidth={2}
            className="group-hover/cta:translate-x-1 transition-transform duration-300"
          />
        </Link>
      </div>
    </div>
  )
}
