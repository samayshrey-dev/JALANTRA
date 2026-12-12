import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import waterQualityImg from '../../assets/images/module-water-quality.jpg';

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
    scope: '200 wards, 15 zones, stormwater drain network & flood hotspots',
  },
  {
    name: 'Chennai Metro Water (CMWSSB)',
    scope: 'Six-reservoir city storage, inflow, outflow and supply records',
  },
  {
    name: 'Terrain & Flood Mapping (FABDEM & CFLOWS)',
    scope: 'Bare-earth elevation baseline and coastal flood hazard outlines',
  },
];

const DATA_DISTINCTIONS = [
  {
    title: 'Recorded measurements',
    detail: 'Measured well depths, reservoir volumes and station lab readings at recorded dates.',
  },
  {
    title: 'Historical information',
    detail: 'Multi-year archives and 2015/2020 inundation locations — not live monitoring feeds.',
  },
  {
    title: 'Geographic datasets',
    detail: 'Official city boundaries, drains and waterways kept at their true spatial scale.',
  },
  {
    title: 'Illustrative visuals',
    detail: 'Background video and comparison imagery establish context only.',
  },
  {
    title: 'Future ML predictions',
    detail: 'Kept isolated and clearly labelled until trained models are formally validated.',
  },
];

export default function SourcesAndAboutSection({ story }) {
  const provenanceList = story.provenance?.results || [];
  const provenanceCount = story.provenance?.count ?? provenanceList.length;

  return (
    <>
      {/* SECTION 09 — BUILT ON REAL INFORMATION */}
      <section
        id="data-sources"
        aria-labelledby="sources-heading"
        className="border-t border-white/[0.07] bg-[#071224] py-24 lg:py-32"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <MotionReveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
                Data Transparency
              </p>
              <h2
                id="sources-heading"
                className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl"
              >
                Built on real information.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#A5B5C8]">
                JALNETRA brings together information from government and environmental monitoring sources to help people explore Chennai&apos;s water systems.
              </p>
            </div>

            <Link
              to="/reports"
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-sm border border-[#42C7E8]/50 bg-[#0B172C] px-4 py-2 text-xs font-medium text-[#F4F8FC] transition-colors hover:border-[#42C7E8] lg:self-auto"
            >
              <FileText className="h-3.5 w-3.5 text-[#42C7E8]" aria-hidden="true" />
              <span>View Full Registry ({provenanceCount || 8} datasets)</span>
            </Link>
          </MotionReveal>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {OFFICIAL_AGENCIES.map((agency, idx) => (
              <MotionReveal
                key={agency.name}
                delayMs={idx * 45}
                className="rounded-sm border border-white/[0.08] bg-[#0B172C] p-6"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#42C7E8]" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-base font-medium text-[#F4F8FC]">
                      {agency.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A5B5C8]">
                      {agency.scope}
                    </p>
                  </div>
                </div>
              </MotionReveal>
            ))}
          </div>

          {/* Transparent Data Distinction Strip */}
          <div className="mt-12 rounded-sm border border-white/[0.09] bg-[#050C1A] p-6 sm:p-8">
            <p className="text-xs font-medium tracking-[0.14em] text-[#42C7E8]">
              Clear Distinctions Across Every Dataset
            </p>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {DATA_DISTINCTIONS.map((d) => (
                <div key={d.title}>
                  <h4 className="font-display text-sm font-medium text-[#F4F8FC]">
                    {d.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#A5B5C8]">
                    {d.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10 — ABOUT JALNETRA */}
      <section
        id="about-jalnetra"
        aria-labelledby="about-heading"
        className="border-t border-white/[0.07] bg-[#050C1A] py-24 lg:py-32"
      >
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-4 sm:px-8 lg:grid-cols-12">
          <MotionReveal className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-sm border border-white/[0.1] bg-[#071224]">
              <img
                src={waterQualityImg}
                alt="Water analysis and urban environmental observation"
                loading="lazy"
                className="h-full w-full object-cover opacity-80"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-tr from-[#050C1A]/85 via-transparent to-transparent"
              />
            </div>
          </MotionReveal>

          <MotionReveal delayMs={60} className="space-y-5 lg:col-span-6">
            <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
              About JALNETRA
            </p>
            <h2
              id="about-heading"
              className="font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl"
            >
              Understanding water. Understanding our city.
            </h2>
            <p className="text-base leading-relaxed text-[#A5B5C8] sm:text-lg">
              JALNETRA is an AI-powered urban water intelligence platform designed to bring Chennai&apos;s water-related information together. It helps people explore groundwater, water supply, flooding and water quality through maps and understandable data.
            </p>
            <p className="text-sm leading-relaxed text-[#A5B5C8]">
              Today, every metric shown across the public story and console reflects verified agency archives, static terrain layers and screening records—while predictive machine learning workflows remain clearly separated until trained models are delivered.
            </p>
            <div className="pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#42C7E8] hover:underline"
              >
                <span>Step into the operational dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </MotionReveal>
        </div>
      </section>
    </>
  );
}
