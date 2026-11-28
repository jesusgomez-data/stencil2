'use client'

import Image from 'next/image'
import Link from 'next/link'

interface EditorialBannerProps {
  imageSrc: string
  alt: string
  href?: string
  priority?: boolean
  /** Vertical focal point of the image (CSS object-position Y), e.g. '30%'. Defaults to '30%'. */
  focusY?: string
}

export default function EditorialBanner({
  imageSrc,
  alt,
  href = '/tienda',
  priority = false,
  focusY = '30%',
}: EditorialBannerProps) {
  return (
    <section className="bg-black py-3 sm:py-5">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <Link
          href={href}
          className="relative block w-full rounded-2xl overflow-hidden border border-white/[0.08] hover:border-white/25 transition-all duration-500 group shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-[#050505]"
        >
          {/* Same size as the "Street Editorial // Modelos" banner (ModelsHeroSection): 16:9 mobile, 1.85:1 sm, 460px md, 490px lg */}
          <div className="relative w-full aspect-[16/9] sm:aspect-[1.85/1] md:aspect-auto md:h-[460px] lg:h-[490px]">
            <Image
              src={imageSrc}
              alt={alt}
              fill
              className="object-cover group-hover:scale-[1.015] transition-transform duration-700"
              style={{ objectPosition: `center ${focusY}` }}
              sizes="(max-width: 1400px) 100vw, 1400px"
              priority={priority}
            />
          </div>
        </Link>
      </div>
    </section>
  )
}
