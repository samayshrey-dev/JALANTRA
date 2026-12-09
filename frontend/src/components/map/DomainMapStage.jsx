import { ArrowUpRight, Compass, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ChennaiRiskMap from './ChennaiRiskMap';
import RevealOnScroll from '../effects/RevealOnScroll';
import Button from '../ui/Button';

/**
 * Reusable map-first spatial workspace header for the 4 urban water domain consoles.
 * Pairs a live choreographed ChennaiRiskMap with concise, plain-language telemetry
 * explaining what is displayed, where it sits, its meaning, date, and source.
 */
export default function DomainMapStage({
  activeModule,
  visibleModules,
  locationType = 'all',
  selectedLocation,
  onSelectLocationId,
  eyebrow,
  title,
  explanation,
  metrics = [],
  sourceText,
  resolutionText,
  isMock = false,
  caution,
  heightPx = 340,
}) {
  const navigate = useNavigate();

  return (
    <RevealOnScroll>
      <section
        aria-label={`${eyebrow || activeModule} map explorer`}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <ChennaiRiskMap
            activeModule={activeModule}
            visibleModules={visibleModules || [activeModule]}
            locationType={locationType}
            selectedLocation={selectedLocation}
            onSelectLocationId={onSelectLocationId}
            autoFocusSelected
            heightPx={heightPx}
          />
        </div>

        <aside className="ocean-panel flex flex-col justify-between rounded p-5 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#28D7FF]">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{eyebrow}</span>
              </div>
              <span
                className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                  isMock
                    ? 'border-amber-400/35 bg-amber-500/10 text-amber-300'
                    : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                {isMock ? 'MOCK / FALLBACK' : 'VERIFIED POSTGIS'}
              </span>
            </div>

            <div>
              <h2 className="font-display text-lg font-medium text-[#F4F8FF]">{title}</h2>
              {selectedLocation?.name && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#28D7FF]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{selectedLocation.name}</span>
                </p>
              )}
              <p className="mt-2 text-xs leading-relaxed text-[#C8D6E8]">{explanation}</p>
            </div>

            {metrics.length > 0 && (
              <dl className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-xs">
                {metrics.map((m) => (
                  <div key={m.label} className="min-w-0">
                    <dt className="text-[10px] uppercase tracking-wider text-[#7E95B3]">
                      {m.label}
                    </dt>
                    <dd className="mt-0.5 truncate font-medium text-[#F4F8FF] tabular-nums">
                      {m.value ?? '—'}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {(sourceText || resolutionText) && (
              <p className="border-t border-white/10 pt-2.5 text-[11px] text-[#8DA3C0]">
                {resolutionText ? `Scale: ${resolutionText}` : ''}
                {resolutionText && sourceText ? ' · ' : ''}
                {sourceText ? `Source: ${sourceText}` : ''}
              </p>
            )}

            {caution && (
              <p className="text-[11px] leading-relaxed text-[#8DA3C0]">{caution}</p>
            )}
          </div>

          <div className="mt-4 flex justify-end border-t border-white/10 pt-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/map')}>
              Open Full GIS Explorer
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </aside>
      </section>
    </RevealOnScroll>
  );
}
