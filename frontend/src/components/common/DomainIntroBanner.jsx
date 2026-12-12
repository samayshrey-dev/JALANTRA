import { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Editorial introduction band with authentic documentary photography (Dashboard & 4 Water Modules only).
 * Avoids any synthetic visuals or heavy overlays, pairing a real photograph with
 * crisp plain-language context and source provenance.
 */
export default function DomainIntroBanner({
  eyebrow,
  title,
  description,
  photo,
  badge,
  actions,
  metaItems = [],
}) {
  const [captionOpen, setCaptionOpen] = useState(false);

  return (
    <section className="overflow-hidden rounded-sm border border-white/12 bg-[#102A3A]">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Main Editorial Copy */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              {eyebrow && (
                <span className="text-[11px] font-medium tracking-[0.12em] text-[#62B6C9]">
                  {eyebrow}
                </span>
              )}
              {badge && (
                <span className="rounded-sm border border-white/15 bg-[#071725] px-2.5 py-0.5 text-[11px] text-[#A6AFB5]">
                  {badge}
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-2xl font-normal tracking-[-0.025em] text-white sm:text-3xl lg:text-[2rem]">
              {title}
            </h1>

            {description && (
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#A6AFB5]">
                {description}
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-4">
            {metaItems.length > 0 ? (
              <dl className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
                {metaItems.map((m) => (
                  <div key={m.label}>
                    <dt className="text-[11px] text-[#A6AFB5]">{m.label}</dt>
                    <dd className="mt-0.5 font-medium text-white tabular-nums">{m.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <span />
            )}
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        </div>

        {/* Real Documentary Photograph Frame */}
        {photo && (
          <div className="relative min-h-[190px] border-t border-white/10 bg-[#071725] lg:col-span-4 lg:border-t-0 lg:border-l">
            <img
              src={photo.src}
              alt={photo.alt}
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#071725]/90 to-transparent"
            />
            <button
              type="button"
              onClick={() => setCaptionOpen((v) => !v)}
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-sm bg-[#071725]/85 px-2 py-1 text-[10px] text-[#A6AFB5] transition-colors hover:text-white"
            >
              <Info className="h-3 w-3 text-[#62B6C9]" aria-hidden="true" />
              <span>Photo credit</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform ${captionOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence>
              {captionOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16 }}
                  className="absolute bottom-10 left-2.5 right-2.5 rounded-sm border border-white/15 bg-[#071725]/95 p-2 text-[10px] leading-snug text-[#F4F1EA]"
                >
                  {photo.caption}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}
