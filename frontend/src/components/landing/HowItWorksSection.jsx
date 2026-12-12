import { MotionReveal } from '../../motion/MotionPrimitives';

const STEPS = [
  {
    num: '01',
    title: 'Collect',
    description: 'Bring together records from trusted government and environmental monitoring sources.',
  },
  {
    num: '02',
    title: 'Understand',
    description: 'Examine water depths, reservoir volumes, terrain and lab parameters clearly.',
  },
  {
    num: '03',
    title: 'Identify',
    description: 'See which parts of Chennai show long-term drawdown, exposure or chemical strain.',
  },
  {
    num: '04',
    title: 'Explore',
    description: 'Navigate interactive maps, compare historical timelines and export source records.',
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-t border-white/10 bg-[#102A3A] py-24 text-white lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-10">
        <MotionReveal className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.14em] text-[#62B6C9]">
            How JALNETRA Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 font-display text-3xl font-normal tracking-[-0.025em] text-white sm:text-5xl"
          >
            From information to understanding.
          </h2>
        </MotionReveal>

        <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {STEPS.map((step, idx) => (
            <MotionReveal
              key={step.num}
              delayMs={idx * 65}
              className="border-t border-white/20 pt-6"
            >
              <span className="font-display text-sm font-medium tracking-[0.12em] text-[#62B6C9]">
                {step.num}
              </span>
              <h3 className="mt-3 font-display text-2xl font-normal text-white">
                {step.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#A6AFB5]">
                {step.description}
              </p>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
