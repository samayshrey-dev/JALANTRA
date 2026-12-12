import { ArrowDown, ArrowRight, Compass } from 'lucide-react';
import { motion } from 'framer-motion';
import { MOTION_EASE } from '../../motion/motionTokens';
import DocumentarySceneMedia from '../story/DocumentarySceneMedia';
import ScrambledText from '../effects/ScrambledText';

export default function HeroSection({
  media,
  reducedMotion = false,
  onExploreChennai,
  onDiscover,
}) {
  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[92vh] items-center overflow-hidden bg-[#050C1A] pt-20"
    >
      {/* Cinematic fullscreen Chennai background treatment */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <DocumentarySceneMedia
          media={media}
          isActive
          isNext={false}
          reducedMotion={reducedMotion}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,12,26,0.58) 0%, rgba(5,12,26,0.45) 45%, rgba(5,12,26,0.96) 100%)',
          }}
        />
      </div>

      {/* Spacious Editorial Foreground — zero dashboard cards or clutter */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 py-20 sm:px-8 lg:py-28">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.45, ease: MOTION_EASE.editorial }}
          className="max-w-3xl"
        >
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium tracking-[0.18em] text-[#42C7E8]">
            <span>JALNETRA</span>
            <span className="h-3 w-px bg-white/25" aria-hidden="true" />
            <span className="text-[#A5B5C8]">
              <ScrambledText>WATER IS OUR FUTURE.</ScrambledText>
            </span>
          </div>

          <h1
            id="hero-heading"
            className="mt-6 font-display text-4xl font-normal leading-[1.06] tracking-[-0.03em] text-[#F4F8FC] sm:text-6xl lg:text-[4.25rem]"
          >
            Understanding Chennai&apos;s Water Challenges.
          </h1>

          <p className="mt-6 text-xl font-normal text-[#42C7E8] sm:text-2xl">
            See how water, weather and the city connect.
          </p>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#A5B5C8] sm:text-lg">
            Explore real information about groundwater, water shortages, flooding and water quality across Chennai.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreChennai}
              className="inline-flex items-center gap-2 rounded-sm bg-[#168BCE] px-6 py-3 text-sm font-medium text-[#F4F8FC] shadow-[0_14px_34px_rgba(22,139,206,0.28)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#1a9be3]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Explore Chennai</span>
            </button>

            <button
              type="button"
              onClick={onDiscover}
              className="inline-flex items-center gap-2 rounded-sm border border-white/20 bg-[#071224]/75 px-6 py-3 text-sm font-medium text-[#F4F8FC] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#42C7E8]/60"
            >
              <span>Discover JALNETRA</span>
              <ArrowRight className="h-4 w-4 text-[#42C7E8]" aria-hidden="true" />
            </button>
          </div>
        </motion.div>

        <button
          type="button"
          onClick={onDiscover}
          className="mt-16 inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#A5B5C8] transition-colors hover:text-[#42C7E8]"
        >
          <ArrowDown
            className={`h-3.5 w-3.5 text-[#42C7E8] ${reducedMotion ? '' : 'animate-bounce'}`}
            aria-hidden="true"
          />
          <span>Scroll to explore Chennai&apos;s story</span>
        </button>
      </div>
    </section>
  );
}
