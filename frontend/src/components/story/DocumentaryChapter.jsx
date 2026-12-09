import { ArrowDown, ArrowUpRight, Compass, Film, Map as MapIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MOTION_DURATION, MOTION_EASE } from '../../motion/motionTokens';
import DocumentarySceneMedia from './DocumentarySceneMedia';

/**
 * Narrative chapter pairing a clean documentary visual opening ("Show the problem")
 * with a restrained science + real PostGIS data reveal ("Explain the science -> Reveal the data").
 *
 * On desktop (`lg+`), the persistent sticky backdrop renders the active documentary video or
 * reveals the choreographed Chennai GIS map behind this scroller; on mobile (`< lg`), each
 * chapter embeds a compact inline documentary video header for natural touch scrolling.
 */
export default function DocumentaryChapter({
  chapterId,
  indexLabel,
  domainLabel,
  problemTitle,
  problemLine,
  media,
  scienceTitle,
  scienceExplanation,
  facts = [],
  caution,
  isMock = false,
  isOfflineFallback = false,
  isActiveScene = false,
  isNextScene = false,
  activeStageMode = 'film',
  reducedMotion = false,
  onInspectMap,
  onReturnToFilm,
  onJumpNext,
  consoleLink,
  consoleLabel = 'Open Console Module',
  selectorSlot = null,
  heroSlot = null,
  headingAs = 'h2',
}) {
  const HeadingTag = headingAs === 'h1' ? 'h1' : 'h2';
  const inMapProof = isActiveScene && activeStageMode === 'map';

  const provenanceBadge = isOfflineFallback
    ? { text: 'OFFLINE MOCK FALLBACK', cls: 'text-amber-300 border-amber-400/35 bg-amber-500/10' }
    : isMock
      ? { text: 'DEMO / MOCK', cls: 'text-amber-300 border-amber-400/35 bg-amber-500/10' }
      : { text: 'VERIFIED POSTGIS', cls: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/10' };

  return (
    <section
      id={`chapter-${chapterId}`}
      data-scene={chapterId}
      aria-labelledby={`chapter-heading-${chapterId}`}
      className="relative"
    >
      {/* Mobile / Tablet inline documentary visual frame (hidden on lg where sticky stage runs full-bleed) */}
      <div className="relative h-64 w-full overflow-hidden border-y border-white/10 sm:h-80 lg:hidden">
        <DocumentarySceneMedia
          media={media}
          isActive={isActiveScene}
          isNext={isNextScene}
          isDataRevealed={false}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* ACT 1 — SHOW THE PROBLEM (Cinematic Documentary Opening) */}
      <div
        data-scene-trigger={`${chapterId}:film`}
        data-scene-key={chapterId}
        data-stage-mode="film"
        className="relative flex min-h-[58vh] flex-col justify-end px-4 py-12 pb-16 sm:px-8 lg:pointer-events-none lg:min-h-[92vh] lg:justify-center lg:py-20"
      >
        <motion.div
          animate={{ opacity: isActiveScene && !inMapProof ? 1 : 0.55 }}
          transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE.editorial }}
          className="max-w-2xl lg:pointer-events-auto"
        >
          <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#9BB0CC]">
            <span className="font-mono text-[#28D7FF]">{indexLabel}</span>
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            <span>{domainLabel}</span>
          </div>

          {heroSlot}

          <HeadingTag
            id={`chapter-heading-${chapterId}`}
            className="mt-4 text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-[#F4F8FF] sm:text-5xl lg:text-[3.5rem]"
          >
            {problemTitle}
          </HeadingTag>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#D8E5F5] sm:text-lg">
            {problemLine}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onInspectMap?.(chapterId)}
              className="inline-flex items-center gap-2 border border-[#28D7FF]/55 bg-[#040914]/75 px-4 py-2.5 text-xs font-medium tracking-wide text-[#F4F8FF] backdrop-blur-sm transition-colors duration-150 hover:border-[#28D7FF] hover:bg-[#28D7FF]/15 active:scale-[0.99]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
              <span>Reveal Chennai Data &amp; Map</span>
            </button>

            {onJumpNext && (
              <button
                type="button"
                onClick={onJumpNext}
                className="inline-flex items-center gap-1.5 text-xs text-[#9BB0CC] transition-colors duration-150 hover:text-white"
              >
                <span>Next Chapter</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </motion.div>
      </div>

      {/* ACT 2 — EXPLAIN THE SCIENCE & REVEAL REAL DATA ON THE MAP */}
      <div
        data-scene-trigger={`${chapterId}:map`}
        data-scene-key={chapterId}
        data-stage-mode="map"
        className="relative flex min-h-[62vh] items-center px-4 py-10 sm:px-8 lg:pointer-events-none lg:min-h-[95vh] lg:py-20"
      >
        <motion.article
          animate={{ opacity: inMapProof || !isActiveScene ? 1 : 0.88 }}
          transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE.editorial }}
          className="w-full max-w-md border-l-2 border-[#28D7FF] bg-[#040914]/92 px-6 py-7 backdrop-blur-md sm:max-w-lg sm:px-7 lg:pointer-events-auto"
        >
          {/* Minimal Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.1] pb-3">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#8DA3C0]">
              <Compass className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
              <span>
                {indexLabel} · Verified Geography
              </span>
            </div>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] tracking-wide ${provenanceBadge.cls}`}
            >
              {provenanceBadge.text}
            </span>
          </div>

          {/* Science explanation */}
          <h3 className="mt-4 text-xl font-normal leading-snug tracking-[-0.02em] text-[#F4F8FF] sm:text-2xl">
            {scienceTitle}
          </h3>

          <p className="mt-2.5 text-sm leading-relaxed text-[#C9D8EC]">
            {scienceExplanation}
          </p>

          {/* Optional domain switcher (station / layer filter) */}
          {selectorSlot && (
            <div className="mt-4 border-t border-white/[0.08] pt-3.5">{selectorSlot}</div>
          )}

          {/* Concise Verified Telemetry Grid */}
          {facts.length > 0 && (
            <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3.5 border-t border-white/[0.09] pt-4 text-xs">
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="text-[10px] font-medium uppercase tracking-[0.09em] text-[#7E96B5]">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 truncate font-mono text-[12px] text-[#F4F8FF] tabular-nums">
                    {fact.value || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {/* Scientific / Resolution Boundary Notice */}
          {caution && (
            <p className="mt-4 border-t border-white/[0.08] pt-3 text-[11px] leading-relaxed text-[#8DA3C0]">
              {caution}
            </p>
          )}

          {/* Footer actions */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
            {consoleLink && (
              <Link
                to={consoleLink}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#28D7FF] transition-colors duration-150 hover:text-white"
              >
                <span>{consoleLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => onReturnToFilm?.(chapterId)}
              className="hidden items-center gap-1.5 text-[11px] text-[#7E96B5] transition-colors duration-150 hover:text-white lg:inline-flex"
            >
              <Film className="h-3 w-3" aria-hidden="true" />
              <span>Documentary View</span>
            </button>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
