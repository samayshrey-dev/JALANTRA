import { ArrowDownRight } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import heroChennaiImg from '../../assets/images/hero-chennai-water.jpg';
import groundwaterImg from '../../assets/images/module-groundwater.jpg';
import scarcityFloodImg from '../../assets/images/module-scarcity-flood.jpg';
import waterQualityImg from '../../assets/images/module-water-quality.jpg';

const THEMES = [
  {
    id: 'challenge-groundwater',
    num: '01',
    title: 'Groundwater',
    line: 'How deep underground water sits beneath neighbourhoods across Chennai.',
    image: groundwaterImg,
    alt: 'Groundwater well extraction in India',
  },
  {
    id: 'challenge-scarcity',
    num: '02',
    title: 'Water Shortage',
    line: 'How much drinking water Chennai holds across its six major lakes.',
    image: heroChennaiImg,
    alt: 'Chennai coastal reservoir and city skyline',
  },
  {
    id: 'challenge-flooding',
    num: '03',
    title: 'Urban Flooding',
    line: 'Why flat land and storm drains make some areas pool during heavy rain.',
    image: scarcityFloodImg,
    alt: 'Heavy urban rainfall and drainage corridors',
  },
  {
    id: 'challenge-contamination',
    num: '04',
    title: 'Water Quality',
    line: 'What local water tests reveal about salts and nitrates across stations.',
    image: waterQualityImg,
    alt: 'Water testing laboratory sample analysis',
  },
];

export default function BigPictureSection({ onSelectTheme }) {
  return (
    <section
      id="big-picture"
      aria-labelledby="big-picture-heading"
      className="border-t border-white/[0.07] bg-[#050C1A] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <MotionReveal className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
              The Big Picture
            </p>
            <h2
              id="big-picture-heading"
              className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl"
            >
              One city. Four water challenges.
            </h2>
          </div>
          <p className="text-base leading-relaxed text-[#A5B5C8] lg:col-span-5 lg:text-lg">
            Chennai depends on water every day. But understanding where water is available, where risks are growing and how different problems connect is not always easy.
          </p>
        </MotionReveal>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2">
          {THEMES.map((theme, idx) => (
            <MotionReveal key={theme.id} delayMs={idx * 60}>
              <button
                type="button"
                onClick={() => onSelectTheme?.(theme.id)}
                className="group relative flex w-full flex-col overflow-hidden rounded-sm border border-white/[0.08] bg-[#071224] text-left transition-colors duration-200 hover:border-[#42C7E8]/45"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={theme.image}
                    alt={theme.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#071224] via-[#071224]/30 to-transparent"
                  />
                  <span className="absolute left-5 top-4 text-xs font-medium tracking-[0.14em] text-[#42C7E8]">
                    {theme.num}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-4 px-6 py-6">
                  <div>
                    <h3 className="font-display text-2xl font-normal text-[#F4F8FC]">
                      {theme.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A5B5C8]">
                      {theme.line}
                    </p>
                  </div>
                  <ArrowDownRight
                    className="h-5 w-5 shrink-0 text-[#42C7E8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
