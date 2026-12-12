import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import { VERIFIED_PHOTOS } from '../../data/storyMedia';

const COMPARISONS = [
  {
    key: 'supply-vs-flood',
    label: 'Water Storage & Wells vs. Flood Exposure',
    leftTitle: 'Groundwater & Reservoir Storage',
    leftSubtitle: 'CGWB well levels and CMWSSB reservoir capacity records.',
    rightTitle: 'Stormwater Runoff & Flood Spots',
    rightSubtitle: 'GCC 10,308 drain segments, CFLOWS zones and 380 past flood spots.',
    leftPhoto: VERIFIED_PHOTOS.groundwaterWell,
    rightPhoto: VERIFIED_PHOTOS.flooding,
  },
  {
    key: 'reservoirs-vs-quality',
    label: 'Surface Supply vs. Water Quality Screening',
    leftTitle: 'Metropolitan Supply Lakes (6 reservoirs)',
    leftSubtitle: 'City-scale storage, inflow and outflow from CMWSSB.',
    rightTitle: 'Station Water-Quality Samples (2,307 records)',
    rightSubtitle: 'Dissolved salts, nitrates and ions tested by TN SW GW and CPCB.',
    leftPhoto: VERIFIED_PHOTOS.reservoir,
    rightPhoto: VERIFIED_PHOTOS.waterLab,
  },
];

export default function DataComparisonSection({ story }) {
  const [splitPct, setSplitPct] = useState(50);
  const [presetKey, setPresetKey] = useState('supply-vs-flood');

  const activePreset =
    COMPARISONS.find((p) => p.key === presetKey) || COMPARISONS[0];
  const gwCount = story.groundwater?.comparisons?.length || 16;
  const reservoirCount = story.reservoirs?.summary?.reservoir_count ?? 6;
  const hotspotTotal =
    (story.flooding?.factors || []).reduce(
      (sum, f) => sum + (f.historical_hotspot_count || 0),
      0
    ) || 380;

  return (
    <section
      id="data-comparison"
      aria-labelledby="data-comparison-heading"
      className="border-t border-[#071725]/10 bg-[#F4F1EA] py-24 text-[#071725] lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-10">
        <MotionReveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-[#31566B]">
              Compare Evidence Side by Side
            </p>
            <h2
              id="data-comparison-heading"
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#071725] sm:text-5xl"
            >
              See how Chennai&apos;s datasets overlap.
            </h2>
            <p className="mt-3 text-base text-[#31566B]">
              Drag the divider to contrast documented storage and groundwater datasets with runoff exposure and lab screening records.
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Comparison theme preset">
            {COMPARISONS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => setPresetKey(preset.key)}
                className={`rounded-sm border px-3.5 py-2 text-xs font-medium transition-colors ${
                  presetKey === preset.key
                    ? 'border-[#071725] bg-[#071725] text-white'
                    : 'border-[#071725]/20 bg-white text-[#31566B] hover:text-[#071725]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </MotionReveal>

        <MotionReveal delayMs={60} className="mt-10">
          <div className="relative h-[420px] w-full overflow-hidden rounded-sm border border-[#071725]/15 bg-[#071725] sm:h-[480px]">
            {/* Base Right Photo Layer */}
            <div className="absolute inset-0">
              <img
                src={activePreset.rightPhoto.src}
                alt={activePreset.rightPhoto.alt}
                loading="lazy"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#071725]/85 via-[#071725]/25 to-transparent"
              />
              <div className="absolute bottom-6 right-6 max-w-sm rounded-sm bg-[#071725]/92 p-5 text-right text-white">
                <p className="text-[11px] font-medium text-[#62B6C9]">Comparison B</p>
                <h3 className="mt-1 font-display text-xl text-white">
                  {activePreset.rightTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A6AFB5]">
                  {activePreset.rightSubtitle}
                </p>
                <p className="mt-2.5 text-xs font-medium text-white tabular-nums">
                  {hotspotTotal} past flood spots · 200 GCC wards
                </p>
              </div>
            </div>

            {/* Clipped Left Photo Layer */}
            <div
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            >
              <img
                src={activePreset.leftPhoto.src}
                alt={activePreset.leftPhoto.alt}
                loading="lazy"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#071725]/85 via-[#071725]/25 to-transparent"
              />
              <div className="absolute bottom-6 left-6 max-w-sm rounded-sm bg-[#071725]/92 p-5 text-white">
                <p className="text-[11px] font-medium text-[#62B6C9]">Comparison A</p>
                <h3 className="mt-1 font-display text-xl text-white">
                  {activePreset.leftTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A6AFB5]">
                  {activePreset.leftSubtitle}
                </p>
                <p className="mt-2.5 text-xs font-medium text-white tabular-nums">
                  {reservoirCount} major reservoirs · {gwCount} well stations
                </p>
              </div>
            </div>

            {/* Divider line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 z-10 w-[2px] bg-[#F4F1EA]"
              style={{ left: `${splitPct}%` }}
            >
              <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#071725]/20 bg-[#F4F1EA] text-[#071725] shadow-md">
                <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            <input
              type="range"
              min={10}
              max={90}
              value={splitPct}
              aria-label="Compare Chennai environmental data layers"
              onChange={(e) => setSplitPct(Number(e.target.value))}
              className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#31566B]">
            <span>
              Comparison blend: <strong className="text-[#071725]">{splitPct}%</strong> /{' '}
              <strong className="text-[#071725]">{100 - splitPct}%</strong>
            </span>
            <span>Real documentary archives &amp; station inventories — zero fabricated forecasts.</span>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
