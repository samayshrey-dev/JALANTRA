import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import { VERIFIED_PHOTOS } from '../../data/storyMedia';
import { formatDateTime } from '../../utils/formatters';

/**
 * The Four Water Challenges — strictly presented as four compact, uniform
 * photographic feature cards on a Soft White (#FFFFFF) editorial surface.
 */
export default function FourChallengesSection({ story }) {
  // Real verified live metrics (only when loaded; clean honest fallback otherwise)
  const gwSample =
    (story.groundwater?.comparisons || []).find((s) => s.latest_depth_m != null) || null;
  const resSummary = story.reservoirs?.summary || {};
  const wqSamples = story.contamination?.samples || story.contamination?.results || [];
  const wqSample = wqSamples.find((s) => s.tds_mg_l != null || s.nitrate_mg_l != null) || null;
  const floodFactors = story.flooding?.factors || [];
  const floodHotspots = floodFactors.reduce(
    (sum, item) => sum + (item.historical_hotspot_count || 0),
    0
  );

  const cards = [
    {
      key: 'groundwater',
      eyebrow: '01 · Groundwater',
      title: 'Beneath the Surface',
      description:
        'Explore how groundwater levels change across Chennai through recorded measurements.',
      photo: VERIFIED_PHOTOS.groundwaterWell,
      readingLabel: gwSample
        ? `${Number(gwSample.latest_depth_m).toFixed(2)} m below ground · ${gwSample.location_name}`
        : '1,334 recorded CGWB depth readings',
      metaNote: 'Source: CGWB historical station logs',
      to: '/groundwater',
      cta: 'Explore Groundwater',
    },
    {
      key: 'scarcity',
      eyebrow: '02 · Water Scarcity',
      title: 'Our Water Supply',
      description:
        "Explore Chennai's major reservoirs and understand the information available about the city's water supply.",
      photo: VERIFIED_PHOTOS.reservoir,
      readingLabel:
        resSummary.storage_pct != null
          ? `${Number(resSummary.storage_pct).toFixed(1)}% combined capacity across ${
              resSummary.reservoir_count ?? 6
            } reservoirs`
          : 'Six metropolitan reservoirs · city scale',
      metaNote: 'Source: CMWSSB storage records',
      to: '/scarcity',
      cta: 'Explore Water Supply',
    },
    {
      key: 'flooding',
      eyebrow: '03 · Urban Flooding',
      title: 'When Water Rises',
      description:
        "Understand how rainfall, drainage and the city's landscape relate to areas exposed to flooding.",
      photo: VERIFIED_PHOTOS.flooding,
      readingLabel: `${floodHotspots || 380} historical inundation locations · 10,308 drains`,
      metaNote: 'Static susceptibility only · GCC + CFLOWS',
      to: '/flooding',
      cta: 'Explore Flood Risk',
    },
    {
      key: 'contamination',
      eyebrow: '04 · Water Quality',
      title: "What's in Our Water?",
      description:
        'Explore recorded water-quality measurements and understand what different results mean.',
      photo: VERIFIED_PHOTOS.waterLab,
      readingLabel: wqSample?.tds_mg_l != null
        ? `${Number(wqSample.tds_mg_l).toFixed(0)} mg/L TDS · ${
            wqSample.sampled_at ? formatDateTime(wqSample.sampled_at).split(',')[0] : 'Recorded sample'
          }`
        : '2,307 TN SW GW & CPCB water samples',
      metaNote: 'Screening reference only · not potability certification',
      to: '/contamination',
      cta: 'Explore Water Quality',
    },
  ];

  return (
    <section
      id="water-challenges"
      aria-labelledby="challenges-heading"
      className="border-t border-[#071725]/10 bg-white py-24 text-[#071725] lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-10">
        <MotionReveal className="flex flex-col justify-between gap-6 border-b border-[#071725]/12 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-[#31566B]">
              Core Focus Areas
            </p>
            <h2
              id="challenges-heading"
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#071725] sm:text-5xl"
            >
              Four water challenges shaping Chennai.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#31566B]">
            Each card below pairs real environmental records with the dedicated workspace where you can inspect local trends and maps.
          </p>
        </MotionReveal>

        {/* Strict 4-card uniform grid — consistent heights, zero glow/glassmorphism */}
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card, idx) => (
            <MotionReveal key={card.key} delayMs={idx * 55}>
              <article className="group flex h-full flex-col overflow-hidden rounded-sm border border-[#071725]/12 bg-[#F4F1EA] transition-all duration-300 hover:-translate-y-1 hover:border-[#31566B]/45">
                {/* Real photograph frame with clean subtle zoom on hover */}
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#102A3A]">
                  <img
                    src={card.photo.src}
                    alt={card.photo.alt}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.1em] text-[#31566B]">
                      {card.eyebrow}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-normal text-[#071725]">
                      {card.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#31566B]">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-6 space-y-4 border-t border-[#071725]/12 pt-4">
                    <div>
                      <p className="text-xs font-medium text-[#071725] tabular-nums">
                        {card.readingLabel}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#31566B]">
                        {card.metaNote}
                      </p>
                    </div>

                    <Link
                      to={card.to}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#071725] transition-colors group-hover:text-[#31566B]"
                    >
                      <span>{card.cta}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[#31566B] transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </article>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
