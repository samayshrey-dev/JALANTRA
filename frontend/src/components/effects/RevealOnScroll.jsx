import { MotionReveal } from '../../motion/MotionPrimitives';

export default function RevealOnScroll({
  children,
  delay = 0,
  className = '',
}) {
  return (
    <MotionReveal delayMs={delay} className={className}>
      {children}
    </MotionReveal>
  );
}
