import { MotionReveal } from '../../motion/MotionPrimitives';

const STEPS = [
  {
    num: '01',
    title: 'Collect',
    description: 'Bring together information from trusted water and environmental sources.',
  },
  {
    num: '02',
    title: 'Understand',
    description: 'Explore measurements, locations and changes over time.',
  },
  {
    num: '03',
    title: 'Identify',
    description: 'Understand where water-related challenges may need attention.',
  },
  {
    num: '04',
    title: 'Explore',
    description: 'Use maps and reports to examine the available information.',
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-t border-white/[0.07] bg-[#050C1A] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <MotionReveal className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.16em] text-[#42C7E8]">
            How JALNETRA Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-[#F4F8FC] sm:text-5xl"
          >
            From information to understanding.
          </h2>
        </MotionReveal>

        <div className="mt-16 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {STEPS.map((step, idx) => (
            <MotionReveal
              key={step.num}
              delayMs={idx * 70}
              className="border-t border-white/[0.15] pt-6"
            >
              <span className="font-display text-sm font-medium tracking-[0.14em] text-[#42C7E8]">
                {step.num}
              </span>
              <h3 className="mt-3 font-display text-2xl font-normal text-[#F4F8FC]">
                {step.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#A5B5C8]">
                {step.description}
              </p>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
