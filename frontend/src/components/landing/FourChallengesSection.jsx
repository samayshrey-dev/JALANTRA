import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import DocumentarySceneMedia from '../story/DocumentarySceneMedia';
import { DOCUMENTARY_MEDIA } from '../../data/storyMedia';
import { formatDateTime } from '../../utils/formatters';

function ChallengeBlock({
  id,
  indexLabel,
  themeLabel,
  heading,
  description,
  facts = [],
  caution,
  ctaLabel,
  ctaTo,
  media,
  isActive,
  isNext,
  reducedMotion,
  reverse = false,
  selectorSlot = null,
  extraSlot = null,
}) {
  return (
    <article
      id={id}
      data-challenge={id}
      aria-labelledby={`${id}-heading`}
      className="border-t border-white/[0.07] py-20 lg:py-28"
    >
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-14">
        {/* Large Editorial Visual Frame */}
        <MotionReveal
          className={`lg:col-span-6 ${reverse ? 'lg:order-2' : 'lg:order-1'}`}
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-white/[0.1] bg-[#071224] shadow-[0_28px_64px_rgba(2,6,18,0.75)]">
            <DocumentarySceneMedia
              media={media}
              isActive={isActive}
              isNext={isNext}
              reducedMotion={reducedMotion}
            />
          </div>
        </MotionReveal>

        {/* Spacious Editorial Data & Explanation Column */}
        <MotionReveal
          delayMs={60}
          className={`space-y-6 lg:col-span-6 ${reverse ? 'lg:order-1' : 'lg:order-2'}`}
        >
          <div>
            <div className="flex items-center gap-3 text-xs font-medium tracking-[0.14em] text-[#42C7E8]">
              <span>{indexLabel}</span>
              <span className="h-3 w-px bg-white/20" aria-hidden="true" />
              <span className="text-[#A5B5C8]">{themeLabel}</span>
            </div>
            <h3
              id={`${id}-heading`}
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-4xl"
            >
              {heading}
            </h3>
            <p className="mt-4 text-base leading-relaxed text-[#A5B5C8]">
              {description}
            </p>
          </div>

          {selectorSlot}
          {extraSlot}

          {facts.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/[0.1] pt-5 text-sm">
              {facts.map((f) => (
                <div key={f.label} className="min-w-0">
                  <dt className="text-xs text-[#A5B5C8]">{f.label}</dt>
                  <dd className="mt-1 truncate font-medium text-[#F4F8FC] tabular-nums">
                    {f.value || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {caution && (
            <p className="border-t border-white/[0.08] pt-4 text-xs leading-relaxed text-[#A5B5C8]">
              {caution}
            </p>
          )}

          <div>
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-2 rounded-sm border border-[#42C7E8]/55 bg-[#0B172C] px-5 py-2.5 text-sm font-medium text-[#F4F8FC] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#42C7E8] hover:bg-[#168BCE]/20"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="h-4 w-4 text-[#42C7E8]" aria-hidden="true" />
            </Link>
          </div>
        </MotionReveal>
      </div>
    </article>
  );
}

export default function FourChallengesSection({ story, reducedMotion = false }) {
  const containerRef = useRef(null);
  const [activeKey, setActiveKey] = useState('challenge-groundwater');
  const [selectedGwId, setSelectedGwId] = useState('');
  const [selectedWqId, setSelectedWqId] = useState('');

  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    const nodes = root.querySelectorAll('[data-challenge]');
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const key = entry.target.getAttribute('data-challenge');
            if (key) setActiveKey(key);
          }
        }
      },
      { threshold: 0.35 }
    );
    nodes.forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, []);

  // 1. Groundwater
  const gwList = story.groundwater?.comparisons || [];
  const activeGw =
    (selectedGwId && gwList.find((s) => s.location_id === selectedGwId)) ||
    gwList.find((s) => s.latest_depth_m != null) ||
    gwList[0] ||
    null;

  // 2. Scarcity
  const resSummary = story.reservoirs?.summary || {};
  const reservoirsList = story.reservoirs?.reservoirs || [];

  // 3. Flooding
  const floodFactors = story.flooding?.factors || [];
  const activeFlood =
    [...floodFactors].sort(
      (a, b) => (b.cflows_hazard_overlap_pct ?? -1) - (a.cflows_hazard_overlap_pct ?? -1)
    )[0] || null;

  // 4. Water Quality
  const wqSamples = story.contamination?.samples || story.contamination?.results || [];
  const activeWq =
    (selectedWqId && wqSamples.find((s) => s.location_id === selectedWqId)) ||
    wqSamples.find((s) => s.nitrate_mg_l != null && s.tds_mg_l != null) ||
    wqSamples[0] ||
    null;

  return (
    <section
      ref={containerRef}
      aria-label="Chennai's four water challenges"
      className="bg-[#071224]"
    >
      <ChallengeBlock
        id="challenge-groundwater"
        indexLabel="01"
        themeLabel="Groundwater"
        heading="What lies beneath."
        description="Groundwater supports homes, businesses and everyday life. JALNETRA brings together historical groundwater measurements to help understand how levels change over time."
        media={DOCUMENTARY_MEDIA.groundwater}
        isActive={activeKey === 'challenge-groundwater'}
        isNext={false}
        reducedMotion={reducedMotion}
        ctaLabel="Explore Groundwater"
        ctaTo="/groundwater"
        selectorSlot={
          gwList.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs text-[#A5B5C8]">
                Select a monitoring location ({gwList.length} wells):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {gwList.slice(0, 6).map((st) => {
                  const chosen = activeGw?.location_id === st.location_id;
                  return (
                    <button
                      key={st.location_id}
                      type="button"
                      onClick={() => setSelectedGwId(st.location_id)}
                      className={`rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                        chosen
                          ? 'border-[#42C7E8] bg-[#168BCE]/25 text-[#F4F8FC]'
                          : 'border-white/15 bg-[#0B172C] text-[#A5B5C8] hover:text-[#F4F8FC]'
                      }`}
                    >
                      {st.location_name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null
        }
        facts={[
          {
            label: 'Station',
            value: activeGw?.location_name || 'Monitoring station',
          },
          {
            label: 'Water Depth (m bgl)',
            value:
              activeGw?.latest_depth_m != null
                ? `${Number(activeGw.latest_depth_m).toFixed(2)} m below ground`
                : '—',
          },
          {
            label: 'Measurement Date',
            value:
              activeGw?.latest_recorded_at || activeGw?.latest_date
                ? formatDateTime(activeGw.latest_recorded_at || activeGw.latest_date).split(',')[0]
                : '—',
          },
          {
            label: 'Data Source',
            value: story.groundwater?.data_source || 'Central Ground Water Board (CGWB)',
          },
        ]}
        caution="Historical well measurements only (metres below ground level). Larger numbers mean water sits deeper underground."
      />

      <ChallengeBlock
        id="challenge-scarcity"
        indexLabel="02"
        themeLabel="Water Shortage"
        heading="Understanding our water supply."
        description="Chennai depends on reservoirs and other water sources. Explore available information about the city's major reservoirs and changing water levels."
        media={DOCUMENTARY_MEDIA.scarcity}
        isActive={activeKey === 'challenge-scarcity'}
        isNext={activeKey === 'challenge-groundwater'}
        reducedMotion={reducedMotion}
        reverse
        ctaLabel="Explore Water Supply"
        ctaTo="/scarcity"
        extraSlot={
          reservoirsList.length > 0 ? (
            <div className="rounded-sm border border-white/[0.08] bg-[#0B172C] p-4">
              <p className="text-xs font-medium text-[#A5B5C8]">
                Six Major Chennai Reservoirs ({reservoirsList.length})
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                {reservoirsList.slice(0, 6).map((r) => (
                  <div key={r.id || r.reservoir || r.name} className="flex justify-between gap-2">
                    <span className="truncate text-[#F4F8FC]">{r.reservoir || r.name}</span>
                    <span className="text-[#42C7E8] tabular-nums">
                      {r.storage_pct != null ? `${Number(r.storage_pct).toFixed(0)}% full` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null
        }
        facts={[
          {
            label: 'Water Stored (mcft)',
            value:
              resSummary.total_storage_mcft != null
                ? `${Number(resSummary.total_storage_mcft).toLocaleString()} mcft`
                : '—',
          },
          {
            label: 'Combined Fill Level',
            value:
              resSummary.storage_pct != null
                ? `${Number(resSummary.storage_pct).toFixed(1)}% of capacity`
                : '—',
          },
          {
            label: 'Recorded Outflow (MLD)',
            value:
              resSummary.total_outflow_mld != null
                ? `${Number(resSummary.total_outflow_mld).toLocaleString()} MLD`
                : '—',
          },
          {
            label: 'Data Source',
            value: `Citywide · ${story.reservoirs?.data_source || 'CMWSSB'}`,
          },
        ]}
        caution="Measured across Chennai's six major lakes (citywide scope). Street-level water demand is never invented."
      />

      <ChallengeBlock
        id="challenge-flooding"
        indexLabel="03"
        themeLabel="Urban Flooding"
        heading="When the city meets heavy rain."
        description="Some parts of a city are more exposed to flooding than others. JALNETRA brings together terrain, drainage and historical information to help understand where water may collect."
        media={DOCUMENTARY_MEDIA.flooding}
        isActive={activeKey === 'challenge-flooding'}
        isNext={activeKey === 'challenge-scarcity'}
        reducedMotion={reducedMotion}
        ctaLabel="Explore Flood Risk"
        ctaTo="/flooding"
        facts={[
          {
            label: 'Sample Zone Highlighted',
            value: activeFlood?.location_name || 'Chennai GCC Zones',
          },
          {
            label: 'Land Elevation (m)',
            value:
              activeFlood?.elevation_m != null
                ? `${Number(activeFlood.elevation_m).toFixed(1)} m above sea level`
                : '—',
          },
          {
            label: 'Drainage & Water Bodies',
            value:
              activeFlood?.drainage_density_km_per_sq_km != null
                ? `${Number(activeFlood.drainage_density_km_per_sq_km).toFixed(2)} km/km² drains`
                : 'GCC stormwater network',
          },
          {
            label: 'Recorded 2015/20 Hotspots',
            value:
              activeFlood?.historical_hotspot_count != null
                ? `${activeFlood.historical_hotspot_count} spots recorded`
                : 'Historical hotspot records',
          },
        ]}
        caution="Shows flood susceptibility based on land height, drains, water bodies and past hotspot records — NOT live rain or flood forecasting."
      />

      <ChallengeBlock
        id="challenge-contamination"
        indexLabel="04"
        themeLabel="Water Quality"
        heading="What's in the water?"
        description="Water quality can vary between locations. Explore available monitoring results and understand how different measurements compare with reference standards."
        media={DOCUMENTARY_MEDIA.contamination}
        isActive={activeKey === 'challenge-contamination'}
        isNext={activeKey === 'challenge-flooding'}
        reducedMotion={reducedMotion}
        reverse
        ctaLabel="Explore Water Quality"
        ctaTo="/contamination"
        selectorSlot={
          wqSamples.length > 0 ? (
            <div>
              <label htmlFor="landing-wq-select" className="block text-xs text-[#A5B5C8]">
                Select a monitoring station ({wqSamples.length} shown):
              </label>
              <select
                id="landing-wq-select"
                value={activeWq?.location_id || ''}
                onChange={(e) => setSelectedWqId(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-white/15 bg-[#0B172C] px-3 py-2 text-xs text-[#F4F8FC] focus:border-[#42C7E8] focus:outline-none"
              >
                {wqSamples.slice(0, 12).map((smp, idx) => (
                  <option key={`${smp.location_id}-${idx}`} value={smp.location_id}>
                    {smp.location_name}{' '}
                    {smp.tds_mg_l != null ? `(TDS ${Math.round(smp.tds_mg_l)} mg/L)` : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : null
        }
        facts={[
          {
            label: 'Total Dissolved Solids',
            value:
              activeWq?.tds_mg_l != null
                ? `${Number(activeWq.tds_mg_l).toFixed(0)} mg/L (Ref: 500)`
                : '—',
          },
          {
            label: 'Nitrate (NO3)',
            value:
              activeWq?.nitrate_mg_l != null
                ? `${Number(activeWq.nitrate_mg_l).toFixed(1)} mg/L (Ref: 45)`
                : '—',
          },
          {
            label: 'Sample Date',
            value:
              activeWq?.sampled_at || activeWq?.recorded_at
                ? formatDateTime(activeWq.sampled_at || activeWq.recorded_at).split(',')[0]
                : '—',
          },
          {
            label: 'Data Source',
            value: story.contamination?.data_source || 'TN SW GW / CPCB',
          },
        ]}
        caution="Screening comparisons against BIS / CPCB reference values only — never confirms drinking-water safety without full certified lab testing."
      />
    </section>
  );
}
