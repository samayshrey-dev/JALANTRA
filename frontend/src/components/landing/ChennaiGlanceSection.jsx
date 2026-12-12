import { MotionReveal } from '../../motion/MotionPrimitives';

/**
 * Large editorial typography showcase of real verified dataset records (#FFFFFF Soft White)
 */
export default function ChennaiGlanceSection({ story }) {
  const monitoredCount = story.dashboard?.summary?.locations_monitored ?? 329;
  const reservoirCount = story.reservoirs?.summary?.reservoir_count ?? 6;

  const facts = [
    {
      figure: '1,334',
      label: 'groundwater observations',
      detail: 'Recorded station depths across CGWB monitoring wells in Chennai.',
    },
    {
      figure: '2,307',
      label: 'water-quality samples',
      detail: 'Laboratory and field parameter measurements from TN SW GW and CPCB.',
    },
    {
      figure: '200 · 15',
      label: 'GCC wards & zones',
      detail: 'Official Greater Chennai Corporation administrative boundaries.',
    },
    {
      figure: String(reservoirCount),
      label: 'major reservoirs',
      detail: 'Metropolitan storage lakes tracked through CMWSSB supply archives.',
    },
    {
      figure: '10,308',
      label: 'stormwater drain segments',
      detail: 'Mapped urban drainage lines overlaid with elevation and flood hotspots.',
    },
    {
      figure: String(monitoredCount),
      label: 'verified spatial entities',
      detail: 'Stations, reservoirs, wards and zones linked cleanly in PostGIS.',
    },
  ];

  return (
    <section
      id="chennai-glance"
      aria-labelledby="chennai-glance-heading"
      className="border-t border-[#071725]/10 bg-white py-24 text-[#071725] lg:py-32"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-10">
        <MotionReveal className="flex flex-col justify-between gap-6 border-b border-[#071725]/12 pb-10 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-[#31566B]">
              Chennai at a Glance
            </p>
            <h2
              id="chennai-glance-heading"
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#071725] sm:text-5xl"
            >
              Measured records, clearly stated.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#31566B]">
            These figures reflect archived agency inventories currently loaded in the system, not continuous real-time sensor feeds.
          </p>
        </MotionReveal>

        <div className="mt-14 grid grid-cols-1 gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((item, idx) => (
            <MotionReveal
              key={item.label}
              delayMs={idx * 50}
              className="border-l border-[#071725]/20 pl-6"
            >
              <p className="font-display text-4xl font-normal tracking-[-0.03em] text-[#071725] tabular-nums sm:text-5xl">
                {item.figure}
              </p>
              <p className="mt-2 text-sm font-medium text-[#31566B]">{item.label}</p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#31566B]/90">
                {item.detail}
              </p>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
