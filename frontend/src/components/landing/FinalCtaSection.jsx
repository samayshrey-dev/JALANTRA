import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import heroChennaiImg from '../../assets/images/hero-chennai-water.jpg';
import logoUrl from '../../assets/logo.svg';

export default function FinalCtaSection({ onExploreChennai }) {
  return (
    <>
      {/* SECTION 11 — FINAL CALL TO ACTION */}
      <section
        id="final-cta"
        aria-labelledby="final-cta-heading"
        className="relative overflow-hidden border-t border-white/[0.08] bg-[#071224] py-28 lg:py-36"
      >
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src={heroChennaiImg}
            alt="Chennai shoreline and reservoirs"
            loading="lazy"
            className="h-full w-full object-cover opacity-25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#050C1A] via-[#050C1A]/80 to-[#071224]/90"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 text-center sm:px-8">
          <MotionReveal className="mx-auto max-w-3xl">
            <h2
              id="final-cta-heading"
              className="font-display text-3xl font-normal tracking-[-0.03em] text-[#F4F8FC] sm:text-5xl lg:text-6xl"
            >
              Chennai&apos;s water story is still unfolding.
            </h2>
            <p className="mt-5 text-base text-[#A5B5C8] sm:text-lg">
              Explore the information. Understand the challenges. See the bigger picture.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={onExploreChennai}
                className="inline-flex items-center gap-2 rounded-sm bg-[#168BCE] px-6 py-3 text-sm font-medium text-[#F4F8FC] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#1a9be3]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Explore Chennai</span>
              </button>

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-sm border border-[#42C7E8]/55 bg-[#050C1A]/85 px-6 py-3 text-sm font-medium text-[#F4F8FC] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#42C7E8]"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4 text-[#42C7E8]" aria-hidden="true" />
              </Link>
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* RESTRAINED FOOTER */}
      <footer className="border-t border-white/[0.08] bg-[#050C1A] px-4 py-10 text-xs text-[#A5B5C8] sm:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <img src={logoUrl} alt="JALNETRA" className="mt-0.5 h-6 w-6 shrink-0" />
            <div>
              <p className="font-display text-sm font-medium text-[#F4F8FC]">
                JALNETRA · India Water Intelligence Initiative
              </p>
              <p className="mt-1 text-xs text-[#A5B5C8]">
                Chennai Urban Water Intelligence Platform · Real datasets sourced from CGWB, CMWSSB, GCC, TN SW GW &amp; CPCB.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link to="/map" className="text-[#42C7E8] hover:underline">
              Full Map
            </Link>
            <Link to="/groundwater" className="hover:text-[#F4F8FC]">
              Groundwater
            </Link>
            <Link to="/scarcity" className="hover:text-[#F4F8FC]">
              Water Supply
            </Link>
            <Link to="/flooding" className="hover:text-[#F4F8FC]">
              Flooding
            </Link>
            <Link to="/contamination" className="hover:text-[#F4F8FC]">
              Water Quality
            </Link>
            <Link to="/alerts" className="hover:text-[#F4F8FC]">
              Alerts
            </Link>
            <Link to="/reports" className="hover:text-[#F4F8FC]">
              Reports
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
