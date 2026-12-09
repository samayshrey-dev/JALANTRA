import { ArrowDown, ArrowUpRight, Compass, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MotionReveal } from '../../motion/MotionPrimitives';
import DocumentarySceneMedia from './DocumentarySceneMedia';

/**
 * Restrained single-stage documentary narrative chapter paired with live verified telemetry.
 * Designed for crisp 60fps scroll performance: no heavy blur layers, no embedded Leaflet instances,
 * and snappy GPU opacity/transform transitions (`220ms`).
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
  reducedMotion = false,
  onJumpNext,
  consoleLink,
  consoleLabel = 'Open Module Console',
  mapLink = '/map',
  selectorSlot = null,
  heroSlot = null,
  headingAs = 'h2',
}) {
  const HeadingTag = headingAs === 'h1' ? 'h1' : 'h2';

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
      {/* Mobile / Tablet compact inline documentary frame */}
      <div className="relative h-56 w-full overflow-hidden border-y border-white/10 sm:h-72 lg:hidden">
        <DocumentarySceneMedia
          media={media}
          isActive={isActiveScene}
          isNext={isNextScene}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Single cohesive chapter frame (no double-height lag or blur stalls) */}
      <div className="relative flex min-h-[54vh] items-center px-4 py-12 sm:px-8 lg:min-h-[82vh] lg:py-20">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Narrative & Problem Context */}
          <MotionReveal className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#9BB0CC]">
              <span className="font-mono text-[#28D7FF]">{indexLabel}</span>
              <span className="h-3 w-px bg-white/20" aria-hidden="true" />
              <span>{domainLabel}</span>
            </div>

            {heroSlot}

            <HeadingTag
              id={`chapter-heading-${chapterId}`}
              className="mt-4 text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-[#F4F8FF] sm:text-5xl lg:text-[3.25rem]"
            >
              {problemTitle}
            </HeadingTag>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#D8E5F5] sm:text-[17px]">
              {problemLine}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {consoleLink && (
                <Link
                  to={consoleLink}
                  className="inline-flex items-center gap-2 border border-[#28D7FF]/60 bg-[#040914]/90 px-4 py-2 text-xs font-medium tracking-wide text-[#F4F8FF] transition-colors duration-150 hover:border-[#28D7FF] hover:bg-[#28D7FF]/15"
                >
                  <span>{consoleLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                </Link>
              )}

              <Link
                to={mapLink}
                className="inline-flex items-center gap-1.5 border border-white/15 bg-[#040914]/80 px-3.5 py-2 text-xs font-medium text-[#C9D8EC] transition-colors duration-150 hover:border-white/35 hover:text-white"
              >
                <MapPin className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                <span>Inspect in GIS Console</span>
              </Link>

              {onJumpNext && (
                <button
                  type="button"
                  onClick={onJumpNext}
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-xs text-[#9BB0CC] transition-colors duration-150 hover:text-white"
                >
                  <span>Next</span>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </MotionReveal>

          {/* Verified Science & Backend Telemetry Panel */}
          <MotionReveal delayMs={40} className="w-full border-l-2 border-[#28D7FF] bg-[#040914]/90 px-5 py-6 sm:px-6 lg:col-span-5">
            <article>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.1] pb-3">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#8DA3C0]">
                <Compass className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                <span>{indexLabel} · Measured Evidence</span>
              </div>
              <span
                className={`border px-2 py-0.5 font-mono text-[10px] tracking-wide ${provenanceBadge.cls}`}
              >
                {provenanceBadge.text}
              </span>
            </div>

            <h3 className="mt-3.5 text-lg font-normal leading-snug tracking-[-0.02em] text-[#F4F8FF] sm:text-xl">
              {scienceTitle}
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-[#C9D8EC] sm:text-sm">
              {scienceExplanation}
            </p>

            {selectorSlot && (
              <div className="mt-4 border-t border-white/[0.08] pt-3.5">{selectorSlot}</div>
            )}

            {facts.length > 0 && (
              <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-white/[0.09] pt-3.5 text-xs">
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

            {caution && (
              <p className="mt-4 border-t border-white/[0.08] pt-3 text-[11px] leading-relaxed text-[#8DA3C0]">
                {caution}
              </p>
            )}
            </article>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
