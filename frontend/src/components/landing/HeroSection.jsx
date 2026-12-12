import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { MOTION_EASE } from '../../motion/motionTokens';
import { VERIFIED_PHOTOS } from '../../data/storyMedia';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function HeroSection({
  reducedMotion = false,
  onExploreChennai,
  onDiscover,
}) {
  const sectionRef = useRef(null);
  const photoWrapRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const frame = photoWrapRef.current;
    if (!section || !frame || reducedMotion || typeof ScrollTrigger === 'undefined') {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        frame,
        { scale: 1.0, opacity: 1 },
        {
          scale: 1.07,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-labelledby="hero-heading"
      className="relative flex min-h-screen items-end overflow-hidden bg-[#071725] pt-24 pb-16 sm:pb-24"
    >
      {/* Full-viewport real documentary photograph of Marina Beach & Chennai coastline */}
      <div
        ref={photoWrapRef}
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
      >
        <img
          src={VERIFIED_PHOTOS.coastAerial.src}
          alt={VERIFIED_PHOTOS.coastAerial.alt}
          className="h-full w-full object-cover object-center"
        />
        {/* Restrained natural scrim purely for editorial typography contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#071725]/45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-[#071725] via-[#071725]/65 to-transparent"
        />
      </div>

      {/* Editorial Foreground */}
      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 sm:px-10">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.55, ease: MOTION_EASE.editorial }}
          className="max-w-3xl"
        >
          <p className="text-xs font-medium tracking-[0.14em] text-[#62B6C9]">
            Chennai Urban Water Observatory
          </p>

          <h1
            id="hero-heading"
            className="mt-4 font-display text-4xl font-normal leading-[1.06] tracking-[-0.028em] text-white sm:text-6xl lg:text-[4.25rem]"
          >
            Understanding Chennai&apos;s Water Challenges.
          </h1>

          <p className="mt-5 max-w-xl text-lg font-normal leading-relaxed text-[#F4F1EA]/90 sm:text-xl">
            See how water, weather and the city connect through recorded groundwater, reservoir, drainage and water-quality datasets.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreChennai}
              className="inline-flex items-center gap-2 rounded-sm bg-[#62B6C9] px-6 py-3 text-sm font-medium text-[#071725] transition-colors duration-150 hover:bg-[#7bc5d6]"
            >
              <span>Explore Chennai</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onDiscover}
              className="inline-flex items-center gap-2 rounded-sm border border-white/30 bg-[#071725]/60 px-6 py-3 text-sm font-medium text-white transition-colors duration-150 hover:border-white"
            >
              <span>Read the Story</span>
            </button>
          </div>
        </motion.div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
          <button
            type="button"
            onClick={onDiscover}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#F4F1EA]/85 transition-colors hover:text-[#62B6C9]"
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
            <span>Scroll to begin</span>
          </button>
          <span className="text-[11px] text-[#A6AFB5]">
            {VERIFIED_PHOTOS.coastAerial.caption}
          </span>
        </div>
      </div>
    </section>
  );
}
