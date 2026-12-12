import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import groundwaterImg from '../../assets/images/module-groundwater.jpg';
import scarcityFloodImg from '../../assets/images/module-scarcity-flood.jpg';

const COMPARISONS = [
  {
    key: 'supply-vs-flood',
    label: 'Water Storage & Wells vs. Flood Exposure',
    leftTitle: 'Supply & Underground Reserves',
    leftSubtitle: 'Historical reservoir storage & CGWB borewell depth measurements.',
    rightTitle: 'Surface Runoff & Drainage Exposure',
    rightSubtitle: 'GCC 10,308 storm drain segments, CFLOWS hazard zones & 380 past flood spots.',
    leftImage: groundwaterImg,
    rightImage: scarcityFloodImg,
  },
  {
    key: 'wells-vs-quality',
    label: 'Well Levels vs. Water Quality Screening',
    leftTitle: 'Depth Measurements (1,334 records)',
    leftSubtitle: 'Station-level water depths tracked across Chennai neighbourhoods.',
    rightTitle: 'Water Quality Readings (2,307 samples)',
    rightSubtitle: 'TN SW GW & CPCB measurements showing salinity (TDS) and nitrates.',
    leftImage: groundwaterImg,
    rightImage: scarcityFloodImg,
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
      className="border-t border-white/[0.07] bg-[#071224] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <MotionReveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
              See the City Differently
            </p>
            <h2
              id="data-comparison-heading"
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl"
            >
              See what the data reveals.
            </h2>
            <p className="mt-3 text-base text-[#A5B5C8]">
              Move the slider to compare different sides of Chennai&apos;s verified historical and geographic water datasets.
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
                    ? 'border-[#42C7E8] bg-[#168BCE]/25 text-[#F4F8FC]'
                    : 'border-white/15 bg-[#0B172C] text-[#A5B5C8] hover:text-[#F4F8FC]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </MotionReveal>

        {/* Interactive Before/After-Style Visual Layer Comparator */}
        <MotionReveal delayMs={60} className="mt-10">
          <div className="relative h-[420px] w-full overflow-hidden rounded-sm border border-white/[0.12] bg-[#050C1A] sm:h-[480px]">
            {/* Base Right Layer */}
            <div className="absolute inset-0">
              <img
                src={activePreset.rightImage}
                alt={activePreset.rightTitle}
                loading="lazy"
                className="h-full w-full object-cover opacity-55"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-l from-[#050C1A]/92 via-[#050C1A]/55 to-transparent"
              />
              <div className="absolute bottom-6 right-6 max-w-sm rounded-sm border border-white/15 bg-[#050C1A]/88 p-5 text-right">
                <p className="text-xs font-medium text-[#42C7E8]">Layer B · Exposure &amp; Runoff</p>
                <h3 className="mt-1 font-display text-xl text-[#F4F8FC]">
                  {activePreset.rightTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A5B5C8]">
                  {activePreset.rightSubtitle}
                </p>
                <p className="mt-2.5 text-xs font-medium text-[#F4F8FC] tabular-nums">
                  {hotspotTotal} past flood spots · 200 GCC wards
                </p>
              </div>
            </div>

            {/* Clipped Left Layer */}
            <div
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
            >
              <img
                src={activePreset.leftImage}
                alt={activePreset.leftTitle}
                loading="lazy"
                className="h-full w-full object-cover opacity-65"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#050C1A]/92 via-[#050C1A]/55 to-transparent"
              />
              <div className="absolute bottom-6 left-6 max-w-sm rounded-sm border border-[#42C7E8]/35 bg-[#050C1A]/90 p-5">
                <p className="text-xs font-medium text-[#42C7E8]">Layer A · Stored Water</p>
                <h3 className="mt-1 font-display text-xl text-[#F4F8FC]">
                  {activePreset.leftTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A5B5C8]">
                  {activePreset.leftSubtitle}
                </p>
                <p className="mt-2.5 text-xs font-medium text-[#F4F8FC] tabular-nums">
                  {reservoirCount} major reservoirs · {gwCount} well stations
                </p>
              </div>
            </div>

            {/* Vertical Divider Handle */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 z-10 w-[2px] bg-[#42C7E8]"
              style={{ left: `${splitPct}%` }}
            >
              <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#42C7E8] bg-[#050C1A] text-[#42C7E8] shadow-lg">
                <MoveHorizontal className="h-4 w-4" />
              </div>
            </div>

            {/* Accessible Invisible Range Input for smooth mouse, touch & keyboard comparison */}
            <input
              type="range"
              min="10"
              max="90"
              value={splitPct}
              onChange={(e) => setSplitPct(Number(e.target.value))}
              aria-label="Slide to compare Chennai water datasets"
              className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A5B5C8]">
            <span>Illustrative visual backdrop comparing verified Chennai datasets — not future predictions.</span>
            <span className="tabular-nums text-[#42C7E8]">Comparison split: {splitPct}% / {100 - splitPct}%</span>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
