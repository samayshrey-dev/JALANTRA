import { useCallback, useRef } from 'react';
import { ArrowDown, ArrowUpRight, Compass, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MotionReveal } from '../../motion/MotionPrimitives';
import DocumentarySceneMedia from './DocumentarySceneMedia';

/**
 * Restrained single-stage documentary narrative chapter paired with a 3D hovering
 * measured-evidence card. Pointer tilt runs purely through CSS custom properties on a DOM ref
 * for zero React re-renders and crisp 60fps compositor performance.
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
  const cardRef = useRef(null);

  const handleCardPointerMove = useCallback(
    (e) => {
      if (reducedMotion || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 9;
      const rotX = (0.5 - py) * 7;
      const el = cardRef.current;
      el.style.setProperty('--rx', `${rotX.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${rotY.toFixed(2)}deg`);
      el.style.setProperty('--tz', '-6px');
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--glare', '0.52');
    },
    [reducedMotion]
  );

  const handleCardPointerLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '1.2deg');
    el.style.setProperty('--ry', '-1.5deg');
    el.style.setProperty('--tz', '0px');
    el.style.setProperty('--gx', '22%');
    el.style.setProperty('--gy', '18%');
    el.style.setProperty('--glare', '0.22');
  }, []);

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

      {/* Single cohesive chapter frame with clear right-rail breathing room (`xl:pr-44`) */}
      <div className="relative flex min-h-[54vh] items-center px-4 py-12 sm:px-8 lg:min-h-[82vh] lg:py-20 lg:pr-32 xl:pr-44">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Narrative & Problem Context */}
          <MotionReveal className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[#A8BCD6]">
              <span className="font-semibold text-[#28D7FF] tabular-nums">{indexLabel}</span>
              <span className="h-3 w-px bg-white/25" aria-hidden="true" />
              <span>{domainLabel}</span>
            </div>

            {heroSlot}

            <HeadingTag
              id={`chapter-heading-${chapterId}`}
              className="mt-4 text-3xl font-normal leading-[1.12] tracking-[-0.015em] text-[#F4F8FF] sm:text-5xl lg:text-[3.35rem]"
            >
              {problemTitle}
            </HeadingTag>

            <p className="mt-4 max-w-xl text-base leading-[1.65] text-[#DCE7F7] sm:text-[18px]">
              {problemLine}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {consoleLink && (
                <Link
                  to={consoleLink}
                  className="inline-flex items-center gap-2 border border-[#28D7FF]/60 bg-[#040914]/90 px-4 py-2 text-xs font-medium tracking-[0.06em] text-[#F4F8FF] shadow-[0_10px_24px_rgba(1,6,18,0.65)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#28D7FF] hover:bg-[#28D7FF]/15"
                >
                  <span>{consoleLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                </Link>
              )}

              <Link
                to={mapLink}
                className="inline-flex items-center gap-1.5 border border-white/20 bg-[#040914]/82 px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-[#D8E5F5] shadow-[0_8px_20px_rgba(1,6,18,0.55)] transition-all duration-150 hover:-translate-y-0.5 hover:border-white/40 hover:text-white"
              >
                <MapPin className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                <span>Inspect in GIS Console</span>
              </Link>

              {onJumpNext && (
                <button
                  type="button"
                  onClick={onJumpNext}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs tracking-wide text-[#9BB0CC] transition-colors duration-150 hover:text-white"
                >
                  <span>Next</span>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </MotionReveal>

          {/* Floating 3D Measured Evidence Panel */}
          <MotionReveal delayMs={40} className="editorial-3d-stage w-full lg:col-span-5">
            <article
              ref={cardRef}
              onMouseMove={handleCardPointerMove}
              onMouseLeave={handleCardPointerLeave}
              className="editorial-3d-card w-full px-5 py-6 sm:px-6"
            >
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.12] pb-3">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#9EB4D0]">
                  <Compass className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                  <span>{indexLabel} · Measured Evidence</span>
                </div>
                <span
                  className={`border px-2 py-0.5 text-[10px] tracking-[0.12em] ${provenanceBadge.cls}`}
                >
                  {provenanceBadge.text}
                </span>
              </div>

              <h3 className="relative z-10 mt-3.5 text-xl font-normal leading-snug tracking-[-0.01em] text-[#F4F8FF] sm:text-[22px]">
                {scienceTitle}
              </h3>

              <p className="relative z-10 mt-2 text-sm leading-[1.6] text-[#D3E0F2]">
                {scienceExplanation}
              </p>

              {selectorSlot && (
                <div className="relative z-10 mt-4 border-t border-white/[0.1] pt-3.5">
                  {selectorSlot}
                </div>
              )}

              {facts.length > 0 && (
                <dl className="relative z-10 mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-white/[0.1] pt-3.5 text-xs">
                  {facts.map((fact) => (
                    <div key={fact.label} className="min-w-0">
                      <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#849BB8]">
                        {fact.label}
                      </dt>
                      <dd className="mt-0.5 truncate text-[13px] font-medium text-[#F4F8FF] tabular-nums">
                        {fact.value || '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {caution && (
                <p className="relative z-10 mt-4 border-t border-white/[0.09] pt-3 text-[11px] italic leading-relaxed text-[#95ABC7]">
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
