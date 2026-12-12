import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import { VERIFIED_PHOTOS } from '../../data/storyMedia';

const OFFICIAL_AGENCIES = [
  {
    name: 'Central Ground Water Board (CGWB)',
    scope: 'Historical well depths and groundwater monitoring blocks',
  },
  {
    name: 'Tamil Nadu Groundwater Sources (TN SW GW)',
    scope: 'Station-level groundwater chemical quality readings',
  },
  {
    name: 'Central Pollution Control Board (CPCB)',
    scope: 'Surface river and national water monitoring station records',
  },
  {
    name: 'Greater Chennai Corporation (GCC)',
    scope: '200 wards, 15 zones, stormwater drain network and flood hotspots',
  },
  {
    name: 'Chennai Metro Water (CMWSSB)',
    scope: 'Six-reservoir city storage, inflow, outflow and supply archives',
  },
  {
    name: 'Terrain & Flood Mapping (FABDEM & CFLOWS)',
    scope: 'Bare-earth elevation baseline and coastal flood hazard outlines',
  },
];

const DATA_DISTINCTIONS = [
  {
    title: 'Recorded measurements',
    detail: 'Well depths, reservoir volumes and station lab readings at recorded dates.',
  },
  {
    title: 'Historical archives',
    detail: 'Multi-year timelines and 2015/2020 flood records — not live streams.',
  },
  {
    title: 'Geographic boundaries',
    detail: 'Official wards, drains and rivers preserved at their true spatial scale.',
  },
  {
    title: 'Documentary photographs',
    detail: 'Verified photography from Wikimedia Commons provides real visual context.',
  },
  {
    title: 'Isolated ML models',
    detail: 'Prediction endpoints stay clearly separated until models are trained and validated.',
  },
];

export default function SourcesAndAboutSection({ story }) {
  const provenanceList = story.provenance?.results || [];
  const provenanceCount = story.provenance?.count ?? provenanceList.length;

  return (
    <>
      {/* SECTION 09 — BUILT ON REAL INFORMATION (#F4F1EA Natural Off-White) */}
      <section
        id="data-sources"
        aria-labelledby="sources-heading"
        className="border-t border-[#071725]/10 bg-[#F4F1EA] py-24 text-[#071725] lg:py-28"
      >
        <div className="mx-auto max-w-[1360px] px-5 sm:px-10">
          <MotionReveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.14em] text-[#31566B]">
                Data Provenance
              </p>
              <h2
                id="sources-heading"
                className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#071725] sm:text-5xl"
              >
                Built on real information.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#31566B]">
                JALNETRA brings together datasets from public water and environmental agencies to make Chennai&apos;s water challenges clearer to read.
              </p>
            </div>

            <Link
              to="/reports"
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-sm border border-[#071725]/25 bg-white px-4 py-2 text-xs font-medium text-[#071725] transition-colors hover:border-[#071725] lg:self-auto"
            >
              <FileText className="h-3.5 w-3.5 text-[#31566B]" aria-hidden="true" />
              <span>View Full Registry ({provenanceCount || 8} datasets)</span>
            </Link>
          </MotionReveal>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {OFFICIAL_AGENCIES.map((agency, idx) => (
              <MotionReveal
                key={agency.name}
                delayMs={idx * 40}
                className="rounded-sm border border-[#071725]/12 bg-white p-6"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#31566B]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-display text-base font-medium text-[#071725]">
                      {agency.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#31566B]">
                      {agency.scope}
                    </p>
                  </div>
                </div>
              </MotionReveal>
            ))}
          </div>

          <div className="mt-10 rounded-sm border border-[#071725]/12 bg-white p-6 sm:p-8">
            <p className="text-xs font-medium tracking-[0.12em] text-[#31566B]">
              Clear Distinctions Across Every Dataset
            </p>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {DATA_DISTINCTIONS.map((d) => (
                <div key={d.title}>
                  <h4 className="font-display text-sm font-medium text-[#071725]">
                    {d.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#31566B]">{d.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10 — ABOUT JALNETRA (#071725 Deep Navy) */}
      <section
        id="about-jalnetra"
        aria-labelledby="about-heading"
        className="border-t border-white/10 bg-[#071725] py-24 text-white lg:py-28"
      >
        <div className="mx-auto grid max-w-[1360px] items-center gap-12 px-5 sm:px-10 lg:grid-cols-12">
          <MotionReveal className="space-y-6 lg:col-span-6">
            <p className="text-xs font-medium tracking-[0.14em] text-[#62B6C9]">
              About JALNETRA
            </p>
            <h2
              id="about-heading"
              className="font-display text-3xl font-normal tracking-[-0.025em] text-white sm:text-5xl"
            >
              Understanding water. Understanding our city.
            </h2>
            <p className="text-base leading-relaxed text-[#A6AFB5] sm:text-lg">
              JALNETRA is an urban water intelligence platform designed to connect groundwater, water supply, urban flooding and water quality through open geographic data and plain visual explanation.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-sm bg-[#62B6C9] px-5 py-2.5 text-sm font-medium text-[#071725] transition-colors hover:bg-[#7bc5d6]"
              >
                <span>Open Operational Console</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/reports"
                className="inline-flex items-center gap-2 rounded-sm border border-white/25 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#62B6C9]"
              >
                <span>Download Source Data</span>
              </Link>
            </div>
          </MotionReveal>

          <MotionReveal delayMs={60} className="lg:col-span-6">
            <figure>
              <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#102A3A]">
                <img
                  src={VERIFIED_PHOTOS.shoreline.src}
                  alt={VERIFIED_PHOTOS.shoreline.alt}
                  loading="lazy"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <figcaption className="mt-2.5 text-[11px] text-[#A6AFB5]">
                {VERIFIED_PHOTOS.shoreline.caption}
              </figcaption>
            </figure>
          </MotionReveal>
        </div>
      </section>
    </>
  );
}
