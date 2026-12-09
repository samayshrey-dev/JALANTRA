import { MotionConfig, motion } from 'framer-motion';
import { usePreferences } from '../context/PreferencesContext';
import {
  MOTION_DURATION,
  PANEL_REVEAL_VARIANTS,
  POPOVER_VARIANTS,
  ROUTE_PAGE_VARIANTS,
  isReducedMotionPreferred,
} from './motionTokens';

/**
 * Root Framer Motion configuration synced with user Preferences (`reducedMotion`)
 * and OS `prefers-reduced-motion`.
 */
export function JalnetraMotionConfig({ children }) {
  let prefReduced = false;
  try {
    const ctx = usePreferences();
    prefReduced = Boolean(ctx?.prefs?.reducedMotion);
  } catch {
    prefReduced = false;
  }

  return (
    <MotionConfig
      reducedMotion={prefReduced ? 'always' : 'user'}
      transition={{ duration: MOTION_DURATION.base }}
    >
      {children}
    </MotionConfig>
  );
}

/**
 * Editorial route entrance transition (GPU opacity + 8px transform only).
 */
export function MotionPage({ children, className = '' }) {
  return (
    <motion.div
      variants={ROUTE_PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Controlled viewport-triggered reveal container without scroll-hijacking or layout jumps.
 */
export function MotionReveal({ children, delayMs = 0, className = '' }) {
  let prefReduced = false;
  try {
    const ctx = usePreferences();
    prefReduced = Boolean(ctx?.prefs?.reducedMotion);
  } catch {
    prefReduced = false;
  }

  const disableMotion =
    isReducedMotionPreferred(prefReduced) || typeof IntersectionObserver === 'undefined';

  if (disableMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      custom={delayMs / 1000}
      variants={PANEL_REVEAL_VARIANTS}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Shared animated popover panel for dropdowns, search lists, and header menus.
 */
export function MotionPopover({ children, className = '', ...rest }) {
  return (
    <motion.div
      variants={POPOVER_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
