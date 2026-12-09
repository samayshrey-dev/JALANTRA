/**
 * JALNETRA Global Motion Design Tokens
 * Single source of truth for durations, editorial easing curves, and Framer Motion variants.
 * Rule: GSAP owns scroll-driven map storytelling; Framer Motion owns UI component transitions;
 * CSS transitions handle lightweight hover/press/focus states without overlap.
 */

export const MOTION_DURATION = {
  micro: 0.12,
  fast: 0.18,
  base: 0.24,
  slow: 0.36,
};

export const MOTION_EASE = {
  editorial: [0.22, 1, 0.36, 1],
  exit: [0.4, 0, 1, 1],
  springTab: {
    type: 'spring',
    stiffness: 420,
    damping: 34,
    mass: 0.8,
  },
};

export const ROUTE_PAGE_VARIANTS = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE.editorial },
  },
};

export const PANEL_REVEAL_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: (delaySec = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.base,
      delay: delaySec,
      ease: MOTION_EASE.editorial,
    },
  }),
};

export const POPOVER_VARIANTS = {
  initial: { opacity: 0, y: -6, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.985,
    transition: { duration: MOTION_DURATION.micro, ease: MOTION_EASE.exit },
  },
};

export const MODAL_BACKDROP_VARIANTS = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: MOTION_DURATION.fast } },
  exit: { opacity: 0, transition: { duration: MOTION_DURATION.micro } },
};

export const MODAL_PANEL_VARIANTS = {
  initial: { opacity: 0, y: 10, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE.editorial },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.985,
    transition: { duration: MOTION_DURATION.micro, ease: MOTION_EASE.exit },
  },
};

export const TOAST_VARIANTS = {
  initial: { opacity: 0, x: 18, scale: 0.97 },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial },
  },
  exit: {
    opacity: 0,
    x: 14,
    scale: 0.97,
    transition: { duration: MOTION_DURATION.micro, ease: MOTION_EASE.exit },
  },
};

export function isReducedMotionPreferred(userPref = false) {
  if (userPref) return true;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}
