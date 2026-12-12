import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import heroChennaiImg from '../../assets/images/hero-chennai-water.jpg';
import groundwaterImg from '../../assets/images/module-groundwater.jpg';
import scarcityFloodImg from '../../assets/images/module-scarcity-flood.jpg';
import waterQualityImg from '../../assets/images/module-water-quality.jpg';

const EXPLORE_CARDS = [
  {
    key: 'groundwater',
    title: 'Groundwater',
    description: 'Explore underground water levels.',
    detail: 'Track well depths and multi-year shifts across CGWB monitoring stations.',
    to: '/groundwater',
    image: groundwaterImg,
    alt: 'Groundwater well extraction landscape',
  },
  {
    key: 'scarcity',
    title: 'Water Supply',
    description: "Explore Chennai's reservoirs.",
    detail: 'Follow storage volume, fill percentage, and daily outflow across six major lakes.',
    to: '/scarcity',
    image: heroChennaiImg,
    alt: 'Chennai water supply reservoirs and skyline',
  },
  {
    key: 'flooding',
    title: 'Flooding',
    description: 'Understand where water may collect.',
    detail: 'Compare elevation, storm drains, water bodies, and past flood hotspots.',
    to: '/flooding',
    image: scarcityFloodImg,
    alt: 'Urban rainfall drainage challenge',
  },
  {
    key: 'contamination',
    title: 'Water Quality',
    description: 'Explore recorded water measurements.',
    detail: 'Inspect dissolved salts, nitrate readings, and Indian reference comparisons.',
    to: '/contamination',
    image: waterQualityImg,
    alt: 'Water quality sample testing',
  },
];

export default function ExploreCardsSection() {
  return (
    <section
      id="explore-topics"
      aria-labelledby="explore-topics-heading"
      className="border-t border-white/[0.07] bg-[#071224] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <MotionReveal className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
            Choose Your Path
          </p>
          <h2
            id="explore-topics-heading"
            className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl"
          >
            What would you like to explore?
          </h2>
          <p className="mt-4 text-base text-[#A5B5C8] sm:text-lg">
            Start with the part of Chennai&apos;s water system you want to understand.
          </p>
        </MotionReveal>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {EXPLORE_CARDS.map((card, idx) => (
            <MotionReveal key={card.key} delayMs={idx * 65}>
              <Link
                to={card.to}
                className="group relative flex h-full min-h-[380px] flex-col justify-end overflow-hidden rounded-sm border border-white/[0.09] bg-[#0B172C] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#42C7E8]/55 hover:shadow-[0_24px_56px_rgba(2,8,20,0.75)]"
              >
                <img
                  src={card.image}
                  alt={card.alt}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#050C1A] via-[#050C1A]/70 to-transparent"
                />

                <div className="relative z-10 space-y-2.5">
                  <h3 className="font-display text-2xl font-normal text-[#F4F8FC]">
                    {card.title}
                  </h3>
                  <p className="text-sm font-medium text-[#42C7E8]">
                    {card.description}
                  </p>
                  <p className="text-xs leading-relaxed text-[#A5B5C8]">
                    {card.detail}
                  </p>
                  <span className="inline-flex items-center gap-1.5 pt-2 text-xs font-medium text-[#F4F8FC] transition-colors group-hover:text-[#42C7E8]">
                    <span>Open {card.title}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
