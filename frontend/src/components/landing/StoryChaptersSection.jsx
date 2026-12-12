import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import { VERIFIED_PHOTOS } from '../../data/storyMedia';
import { formatDateTime } from '../../utils/formatters';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

function EditorialStoryBand({
  id,
  indexLabel,
  chapterLabel,
  headline,
  body,
  photo,
  facts = [],
  caution,
  ctaLabel,
  ctaTo,
  tone = 'dark',
  reverse = false,
  reducedMotion = false,
  selectorSlot = null,
}) {
  const frameRef = useRef(null);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || reducedMotion || typeof ScrollTrigger === 'undefined') return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { scale: 0.96, y: 18 },
        {
          scale: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            end: 'top 42%',
            scrub: true,
          },
        }
      );
    }, frameRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const toneClasses =
    tone === 'warm'
      ? {
          section: 'bg-[#F4F1EA] text-[#071725] border-t border-[#071725]/10',
          eyebrow: 'text-[#31566B]',
          heading: 'text-[#071725]',
          body: 'text-[#31566B]',
          divider: 'border-[#071725]/14',
          dt: 'text-[#31566B]',
          dd: 'text-[#071725]',
          cta: 'border-[#071725]/25 bg-white text-[#071725] hover:border-[#071725] hover:bg-[#071725] hover:text-white',
          caption: 'text-[#31566B]',
        }
      : tone === 'ocean'
        ? {
            section: 'bg-[#102A3A] text-white border-t border-white/10',
            eyebrow: 'text-[#62B6C9]',
            heading: 'text-white',
            body: 'text-[#A6AFB5]',
            divider: 'border-white/14',
            dt: 'text-[#A6AFB5]',
            dd: 'text-white',
            cta: 'border-[#62B6C9]/60 bg-[#071725] text-white hover:border-[#62B6C9] hover:bg-[#31566B]',
            caption: 'text-[#A6AFB5]',
          }
        : {
            section: 'bg-[#071725] text-white border-t border-white/10',
            eyebrow: 'text-[#62B6C9]',
            heading: 'text-white',
            body: 'text-[#A6AFB5]',
            divider: 'border-white/14',
            dt: 'text-[#A6AFB5]',
            dd: 'text-white',
            cta: 'border-[#62B6C9]/60 bg-[#102A3A] text-white hover:border-[#62B6C9] hover:bg-[#31566B]',
            caption: 'text-[#A6AFB5]',
          };

  return (
    <article
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`${toneClasses.section} py-20 lg:py-24`}
    >
      <div className="mx-auto grid max-w-[1360px] items-center gap-10 px-5 sm:px-10 lg:grid-cols-12 lg:gap-14">
        <div className={`lg:col-span-6 ${reverse ? 'lg:order-2' : 'lg:order-1'}`}>
          <figure ref={frameRef} className="overflow-hidden will-change-transform">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#071725]">
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <figcaption className={`mt-2.5 text-[11px] ${toneClasses.caption}`}>
              {photo.caption}
            </figcaption>
          </figure>
        </div>

        <MotionReveal
          className={`space-y-6 lg:col-span-6 ${reverse ? 'lg:order-1' : 'lg:order-2'}`}
        >
          <div>
            <p className={`text-xs font-medium tracking-[0.14em] ${toneClasses.eyebrow}`}>
              {indexLabel} · {chapterLabel}
            </p>
            <h3
              id={`${id}-heading`}
              className={`mt-3 font-display text-3xl font-normal leading-[1.15] tracking-[-0.025em] sm:text-4xl ${toneClasses.heading}`}
            >
              {headline}
            </h3>
            <p className={`mt-4 text-base leading-relaxed ${toneClasses.body}`}>{body}</p>
          </div>

          {selectorSlot}

          {facts.length > 0 && (
            <dl className={`grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-5 text-sm ${toneClasses.divider}`}>
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className={`text-xs ${toneClasses.dt}`}>{fact.label}</dt>
                  <dd className={`mt-1 truncate font-medium tabular-nums ${toneClasses.dd}`}>
                    {fact.value || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {caution && (
            <p className={`border-t pt-3.5 text-xs leading-relaxed ${toneClasses.divider} ${toneClasses.body}`}>
              {caution}
            </p>
          )}

          <div>
            <Link
              to={ctaTo}
              className={`inline-flex items-center gap-2 rounded-sm border px-5 py-2.5 text-sm font-medium transition-colors duration-150 ${toneClasses.cta}`}
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </MotionReveal>
      </div>
    </article>
  );
}

export default function StoryChaptersSection({ story, reducedMotion = false }) {
  const [selectedGwId, setSelectedGwId] = useState('');
  const [selectedWqId, setSelectedWqId] = useState('');

  const gwList = story.groundwater?.comparisons || [];
  const activeGw =
    (selectedGwId && gwList.find((s) => s.location_id === selectedGwId)) ||
    gwList.find((s) => s.latest_depth_m != null) ||
    gwList[0] ||
    null;

  const resSummary = story.reservoirs?.summary || {};
  const reservoirsList = story.reservoirs?.reservoirs || [];

  const floodFactors = story.flooding?.factors || [];
  const activeFlood =
    [...floodFactors].sort(
      (a, b) => (b.cflows_hazard_overlap_pct ?? -1) - (a.cflows_hazard_overlap_pct ?? -1)
    )[0] || null;
  const hotspotTotal =
    floodFactors.reduce((sum, f) => sum + (f.historical_hotspot_count || 0), 0) || 380;

  const wqSamples = story.contamination?.samples || story.contamination?.results || [];
  const activeWq =
    (selectedWqId && wqSamples.find((s) => s.location_id === selectedWqId)) ||
    wqSamples.find((s) => s.nitrate_mg_l != null && s.tds_mg_l != null) ||
    wqSamples[0] ||
    null;

  return (
    <section aria-label="Chennai water documentary stories">
      {/* Story 2 — Beneath the Surface (#071725 Deep Navy) */}
      <EditorialStoryBand
        id="story-groundwater"
        indexLabel="Story 02"
        chapterLabel="Beneath the Surface"
        headline="Much of Chennai's water lies beneath our feet."
        body={
          activeGw?.latest_depth_m != null
            ? `Across Greater Chennai, observation wells track how far groundwater sits below street level. At ${
                activeGw.location_name
              }, the latest verified CGWB reading places water ${Number(
                activeGw.latest_depth_m
              ).toFixed(2)} metres underground.`
            : 'Across Greater Chennai, observation wells track how far groundwater sits below street level over monsoon and dry seasons using 1,334 recorded CGWB observations.'
        }
        photo={VERIFIED_PHOTOS.groundwaterWell}
        tone="dark"
        reducedMotion={reducedMotion}
        selectorSlot={
          gwList.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {gwList.slice(0, 4).map((st) => {
                const chosen = activeGw?.location_id === st.location_id;
                return (
                  <button
                    key={st.location_id}
                    type="button"
                    onClick={() => setSelectedGwId(st.location_id)}
                    className={`rounded-sm border px-3 py-1.5 text-xs transition-colors ${
                      chosen
                        ? 'border-[#62B6C9] bg-[#31566B] text-white'
                        : 'border-white/20 bg-[#102A3A] text-[#A6AFB5] hover:text-white'
                    }`}
                  >
                    {st.location_name}
                  </button>
                );
              })}
            </div>
          ) : null
        }
        facts={[
          {
            label: 'Monitoring station',
            value: activeGw?.location_name || 'Chennai CGWB network',
          },
          {
            label: 'Recorded depth',
            value:
              activeGw?.latest_depth_m != null
                ? `${Number(activeGw.latest_depth_m).toFixed(2)} m below ground`
                : '1,334 well logs',
          },
          {
            label: 'Observation date',
            value:
              activeGw?.latest_recorded_at || activeGw?.latest_date
                ? formatDateTime(activeGw.latest_recorded_at || activeGw.latest_date).split(',')[0]
                : '2019–2024 logs',
          },
          {
            label: 'Data source',
            value: story.groundwater?.data_source || 'CGWB',
          },
        ]}
        caution="Values represent recorded historical station depths without extrapolated future forecasts."
        ctaLabel="Open Groundwater Analytics"
        ctaTo="/groundwater"
      />

      {/* Story 3 — The Water We Depend On (#F4F1EA Natural Off-White) */}
      <EditorialStoryBand
        id="story-supply"
        indexLabel="Story 03"
        chapterLabel="The Water We Depend On"
        headline="Every drop has a journey."
        body={
          resSummary.storage_pct != null
            ? `Much of Chennai's piped drinking water is stored in six reservoirs around the city. Together they hold ${Number(
                resSummary.storage_pct
              ).toFixed(1)}% of full capacity across ${
                resSummary.reservoir_count ?? 6
              } CMWSSB lakes.`
            : "Chennai's daily piped water depends on storage held across six reservoirs — Red Hills, Chembarambakkam, Poondi, Cholavaram, Kannankottai Thervoy Kandigai and Veeranam."
        }
        photo={VERIFIED_PHOTOS.reservoir}
        tone="warm"
        reverse
        reducedMotion={reducedMotion}
        selectorSlot={
          reservoirsList.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {reservoirsList.slice(0, 6).map((res) => {
                const label = res.reservoir_name || res.reservoir || res.name;
                return (
                  <div
                    key={label}
                    className="rounded-sm border border-[#071725]/12 bg-white px-3 py-2 text-xs"
                  >
                    <p className="truncate font-medium text-[#071725]">{label}</p>
                    <p className="mt-0.5 text-[#31566B] tabular-nums">
                      {res.storage_pct != null ? `${Number(res.storage_pct).toFixed(1)}% full` : 'Recorded'}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : null
        }
        facts={[
          {
            label: 'Combined capacity',
            value:
              resSummary.storage_pct != null
                ? `${Number(resSummary.storage_pct).toFixed(1)}% (${Number(
                    resSummary.total_storage_mcft || 0
                  ).toLocaleString()} mcft)`
                : 'Six city reservoirs',
          },
          {
            label: 'Outflow recorded',
            value:
              resSummary.total_outflow_mld != null
                ? `${Number(resSummary.total_outflow_mld).toFixed(1)} MLD`
                : 'See Supply view',
          },
          {
            label: 'Geographic scale',
            value: 'City / six-reservoir network',
          },
          {
            label: 'Data source',
            value: story.reservoirs?.data_source || 'CMWSSB',
          },
        ]}
        caution="Water-supply records apply strictly at city and six-reservoir scale; individual ward household demand is never estimated or fabricated."
        ctaLabel="Explore Water Supply"
        ctaTo="/scarcity"
      />

      {/* Story 4 — When the Rain Arrives (#102A3A Dark Ocean) */}
      <EditorialStoryBand
        id="story-flooding"
        indexLabel="Story 04"
        chapterLabel="When the Rain Arrives"
        headline="Rain changes the way a city moves."
        body={
          activeFlood
            ? `When intense northeast monsoon rain arrives, low coastal elevation and drainage capacity govern where stormwater collects. Across Chennai, ${activeFlood.location_name} averages ${
                activeFlood.elevation_m != null ? `${Number(activeFlood.elevation_m).toFixed(1)} m` : 'low'
              } elevation alongside surveyed stormwater corridors.`
            : 'When intense northeast monsoon rain arrives, Chennai’s gentle coastal terrain, stormwater drains and waterways determine where surface runoff slows down and accumulates.'
        }
        photo={VERIFIED_PHOTOS.flooding}
        tone="ocean"
        reducedMotion={reducedMotion}
        facts={[
          {
            label: 'Stormwater network',
            value: '10,308 GCC drain segments',
          },
          {
            label: 'Historical hotspots',
            value: `${hotspotTotal} recorded 2015 / 2020 locations`,
          },
          {
            label: 'Highest CFLOWS overlap zone',
            value: activeFlood
              ? `${activeFlood.location_name} (${activeFlood.cflows_hazard_overlap_pct ?? '—'}%)`
              : 'CFLOWS coastal envelope',
          },
          {
            label: 'Data sources',
            value: 'GCC SWD + FABDEM + CFLOWS',
          },
        ]}
        caution="Shows static terrain and drainage susceptibility across 200 GCC wards and 15 zones — not a real-time rainfall or flood forecast."
        ctaLabel="Explore Flood Susceptibility"
        ctaTo="/flooding"
      />

      {/* Story 5 — Understanding Water Quality (#F4F1EA Natural Off-White) */}
      <EditorialStoryBand
        id="story-quality"
        indexLabel="Story 05"
        chapterLabel="Understanding Water Quality"
        headline="Water is not just about how much we have."
        body={
          activeWq
            ? `Knowing how much water exists is only half the picture. Monitoring stations tested across Chennai record dissolved salts, nitrates and ions — at ${
                activeWq.location_name
              }, dissolved solids measured ${
                activeWq.tds_mg_l != null ? `${Number(activeWq.tds_mg_l).toFixed(0)} mg/L` : 'within sample records'
              }.`
            : 'Water quality varies widely from place to place depending on coastal saltwater intrusion, shallow recharge and urban runoff across TN SW GW and CPCB stations.'
        }
        photo={VERIFIED_PHOTOS.waterLab}
        tone="warm"
        reverse
        reducedMotion={reducedMotion}
        selectorSlot={
          wqSamples.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {wqSamples.slice(0, 4).map((sample) => {
                const chosen = activeWq?.location_id === sample.location_id;
                return (
                  <button
                    key={`${sample.location_id}-${sample.id || sample.sampled_at}`}
                    type="button"
                    onClick={() => setSelectedWqId(sample.location_id)}
                    className={`rounded-sm border px-3 py-1.5 text-xs transition-colors ${
                      chosen
                        ? 'border-[#071725] bg-[#071725] text-white'
                        : 'border-[#071725]/20 bg-white text-[#31566B] hover:border-[#071725]'
                    }`}
                  >
                    {sample.location_name}
                  </button>
                );
              })}
            </div>
          ) : null
        }
        facts={[
          {
            label: 'Sampled station',
            value: activeWq?.location_name || 'TN SW GW / CPCB station',
          },
          {
            label: 'Dissolved solids / Nitrate',
            value: `${activeWq?.tds_mg_l != null ? `${Number(activeWq.tds_mg_l).toFixed(0)} mg/L TDS` : '—'} · ${
              activeWq?.nitrate_mg_l != null ? `${Number(activeWq.nitrate_mg_l).toFixed(1)} mg/L NO₃` : '—'
            }`,
          },
          {
            label: 'Sample recorded',
            value:
              activeWq?.sampled_at || activeWq?.recorded_at
                ? formatDateTime(activeWq.sampled_at || activeWq.recorded_at).split(',')[0]
                : '2,307 archived samples',
          },
          {
            label: 'Reference standard',
            value: 'BIS 10500 / CPCB reference',
          },
        ]}
        caution="Screening comparisons indicate chemical reference levels only and never certify drinking-water potability."
        ctaLabel="Explore Water Quality"
        ctaTo="/contamination"
      />
    </section>
  );
}
