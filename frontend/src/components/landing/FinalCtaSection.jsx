import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import { VERIFIED_PHOTOS } from '../../data/storyMedia';
import logoUrl from '../../assets/logo.svg';

export default function FinalCtaSection({ onExploreChennai }) {
  return (
    <>
      {/* SECTION 11 — FINAL CALL TO ACTION */}
      <section
        id="final-cta"
        aria-labelledby="final-cta-heading"
        className="relative overflow-hidden border-t border-white/10 bg-[#102A3A] py-28 text-white lg:py-36"
      >
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src={VERIFIED_PHOTOS.reservoir.src}
            alt={VERIFIED_PHOTOS.reservoir.alt}
            loading="lazy"
            className="h-full w-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#071725]/70"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-[1360px] px-5 text-center sm:px-10">
          <MotionReveal className="mx-auto max-w-3xl">
            <h2
              id="final-cta-heading"
              className="font-display text-3xl font-normal tracking-[-0.025em] text-white sm:text-5xl lg:text-[3.5rem]"
            >
              Chennai&apos;s water story is still unfolding.
            </h2>
            <p className="mt-5 text-base text-[#F4F1EA]/90 sm:text-lg">
              Explore the information. Understand the challenges. See the bigger picture.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={onExploreChennai}
                className="inline-flex items-center gap-2 rounded-sm bg-[#62B6C9] px-6 py-3 text-sm font-medium text-[#071725] transition-colors hover:bg-[#7bc5d6]"
              >
                <span>Explore Chennai</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-sm border border-white/30 bg-[#071725]/75 px-6 py-3 text-sm font-medium text-white transition-colors hover:border-white"
              >
                <span>Open Dashboard</span>
              </Link>
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* EDITORIAL FOOTER */}
      <footer className="border-t border-white/10 bg-[#071725] px-5 py-12 text-xs text-[#A6AFB5] sm:px-10">
        <div className="mx-auto grid max-w-[1360px] gap-8 lg:grid-cols-12 lg:items-start">
          <div className="flex items-start gap-3.5 lg:col-span-5">
            <img src={logoUrl} alt="JALNETRA" className="mt-0.5 h-7 w-7 shrink-0" />
            <div>
              <p className="font-display text-sm font-medium text-white">
                JALNETRA · India Water Intelligence Initiative
              </p>
              <p className="mt-1.5 max-w-md leading-relaxed text-[#A6AFB5]">
                Chennai Urban Water Observatory presenting verified records on groundwater depth, six-reservoir water supply, urban flood susceptibility and water quality.
              </p>
            </div>
          </div>

          <div className="lg:col-span-4">
            <p className="font-medium text-white">Navigation</p>
            <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2">
              <Link to="/map" className="text-[#62B6C9] hover:underline">
                Explore Map
              </Link>
              <Link to="/groundwater" className="hover:text-white">
                Groundwater
              </Link>
              <Link to="/scarcity" className="hover:text-white">
                Water Supply
              </Link>
              <Link to="/flooding" className="hover:text-white">
                Flooding
              </Link>
              <Link to="/contamination" className="hover:text-white">
                Water Quality
              </Link>
              <Link to="/alerts" className="hover:text-white">
                Alerts
              </Link>
              <Link to="/reports" className="hover:text-white">
                Reports
              </Link>
            </div>
          </div>

          <div className="lg:col-span-3">
            <p className="font-medium text-white">Data Sources &amp; Media</p>
            <p className="mt-2.5 leading-relaxed text-[#A6AFB5]">
              Datasets: CGWB, CMWSSB, GCC, TN SW GW, CPCB, FABDEM, CFLOWS. Photographs: Wikimedia Commons (CC BY-SA, GODL-India, Public domain).
            </p>
            <p className="mt-2 text-[11px] text-[#A6AFB5]/80">
              © 2026 JALNETRA · Chennai Study Area
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
