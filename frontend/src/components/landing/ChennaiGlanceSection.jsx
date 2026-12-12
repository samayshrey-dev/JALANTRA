import { MotionReveal } from '../../motion/MotionPrimitives';
import heroChennaiImg from '../../assets/images/hero-chennai-water.jpg';

export default function ChennaiGlanceSection({ story }) {
  const monitoredCount = story.dashboard?.summary?.locations_monitored ?? 329;
  const reservoirCount = story.reservoirs?.summary?.reservoir_count ?? 6;

  const facts = [
    {
      figure: String(monitoredCount),
      label: 'verified spatial entities tracked across Greater Chennai',
    },
    {
      figure: '200 · 15',
      label: 'GCC administrative wards organised inside 15 urban zones',
    },
    {
      figure: '1,334',
      label: 'historical groundwater well readings from CGWB',
    },
    {
      figure: '2,307',
      label: 'water-quality samples from TN SW GW and CPCB stations',
    },
    {
      figure: String(reservoirCount),
      label: 'major reservoirs supplying metropolitan Chennai (CMWSSB)',
    },
    {
      figure: '10,308',
      label: 'surveyed stormwater drain segments mapped across the city',
    },
  ];

  return (
    <section
      id="chennai-glance"
      aria-labelledby="chennai-glance-heading"
      className="relative overflow-hidden border-t border-white/[0.07] bg-[#050C1A] py-24 lg:py-36"
    >
      {/* Large atmospheric Chennai coastal backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={heroChennaiImg}
          alt="Satellite-inspired view of Chennai water systems and coastline"
          loading="lazy"
          className="h-full w-full object-cover opacity-20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#050C1A] via-[#050C1A]/78 to-[#050C1A]"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8">
        <MotionReveal className="max-w-3xl">
          <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
            Chennai at a Glance
          </p>
          <h2
            id="chennai-glance-heading"
            className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl lg:text-[3.5rem]"
          >
            A closer look at Chennai.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#A5B5C8] sm:text-lg">
            Every figure below corresponds directly to the verified agency records and city boundary datasets loaded into JALNETRA.
          </p>
        </MotionReveal>

        {/* Large editorial typography pairs — zero dense KPI box grid */}
        <div className="mt-16 grid grid-cols-1 gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((item, idx) => (
            <MotionReveal
              key={item.label}
              delayMs={idx * 55}
              className="border-l border-white/[0.15] pl-6"
            >
              <p className="font-display text-4xl font-normal tracking-[-0.03em] text-[#42C7E8] tabular-nums sm:text-5xl">
                {item.figure}
              </p>
              <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-[#F4F8FC]">
                {item.label}
              </p>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
