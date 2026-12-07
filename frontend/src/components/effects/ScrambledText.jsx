import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export default function ScrambledText({
  children,
  className = '',
  effect = 'scramble',
  radius = 100,
  strength = 1,
  trail = 0.6,
  duration = 1.2,
  speed = 0.5,
  scrambleChars = '.:',
  clickBurst = true,
  intro = true,
  as: Component = 'span',
}) {
  const targetText = useMemo(() => String(children ?? ''), [children]);
  const [displayText, setDisplayText] = useState(targetText);
  const containerRef = useRef(null);
  const charRefs = useRef([]);
  const rafRef = useRef(0);
  const activeScrambleRef = useRef(false);

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const pickGlyph = useCallback(
    () => scrambleChars[Math.floor(Math.random() * scrambleChars.length)] || '.',
    [scrambleChars]
  );

  const runScramblePass = useCallback(
    (passDurationSec = duration, intensity = strength) => {
      if (prefersReducedMotion() || effect !== 'scramble') {
        setDisplayText(targetText);
        return;
      }

      cancelAnimationFrame(rafRef.current);
      activeScrambleRef.current = true;
      const totalMs = Math.max(250, passDurationSec * 1000);
      const start = performance.now();
      const stepInterval = Math.max(24, 65 - speed * 45);
      let lastTick = 0;

      const step = (now) => {
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / totalMs);

        if (now - lastTick >= stepInterval || progress >= 1) {
          lastTick = now;
          const revealedCount = Math.floor(progress * targetText.length);
          const next = targetText
            .split('')
            .map((ch, idx) => {
              if (ch === ' ' || ch === '\n') return ch;
              if (idx < revealedCount) return ch;
              const scrambleWindow = Math.max(2, Math.round(targetText.length * trail * 0.45));
              if (idx <= revealedCount + scrambleWindow && Math.random() < Math.min(1, intensity)) {
                return pickGlyph();
              }
              return ch;
            })
            .join('');
          setDisplayText(next);
        }

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          activeScrambleRef.current = false;
          setDisplayText(targetText);
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [duration, effect, pickGlyph, speed, strength, targetText, trail]
  );

  useEffect(() => {
    if (intro) {
      runScramblePass(duration, strength);
    } else {
      setDisplayText(targetText);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [duration, intro, runScramblePass, strength, targetText]);

  const handlePointerMove = (e) => {
    if (prefersReducedMotion() || activeScrambleRef.current || effect !== 'scramble') return;
    const pointerX = e.clientX;
    const pointerY = e.clientY;
    const chars = targetText.split('');

    const next = chars
      .map((ch, idx) => {
        if (ch === ' ' || ch === '\n') return ch;
        const el = charRefs.current[idx];
        if (!el) return ch;
        const rect = el.getBoundingClientRect();
        const dx = pointerX - (rect.left + rect.width / 2);
        const dy = pointerY - (rect.top + rect.height / 2);
        const dist = Math.hypot(dx, dy);
        if (dist < radius && Math.random() < 0.35 * Math.min(1, strength)) {
          return pickGlyph();
        }
        return ch;
      })
      .join('');

    setDisplayText(next);
  };

  const handlePointerLeave = () => {
    if (!activeScrambleRef.current) {
      setDisplayText(targetText);
    }
  };

  const handleClick = () => {
    if (clickBurst) {
      runScramblePass(Math.min(0.8, duration * 0.7), strength);
    }
  };

  return (
    <Component
      ref={containerRef}
      aria-label={targetText}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      className={`inline-block cursor-default select-none ${className}`}
    >
      {displayText.split('').map((ch, idx) => (
        <span
          key={idx}
          ref={(el) => {
            charRefs.current[idx] = el;
          }}
          aria-hidden="true"
          className={ch !== targetText[idx] ? 'text-[#28D7FF]' : undefined}
        >
          {ch}
        </span>
      ))}
    </Component>
  );
}
