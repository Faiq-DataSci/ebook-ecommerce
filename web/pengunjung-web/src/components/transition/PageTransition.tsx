import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export interface PageTransitionProps {
  children?: ReactNode;
  /** Route identity key; defaults to the current pathname. */
  routeKey?: string;
  className?: string;
}

const TRANSITION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PageTransition({
  children,
  routeKey,
  className = '',
}: PageTransitionProps) {
  const outlet = useOutlet();
  const location = useLocation();
  const framerReducedMotion = useReducedMotion();
  const mediaReducedMotion = usePrefersReducedMotion();
  const reduceMotion = Boolean(framerReducedMotion || mediaReducedMotion);

  const activeKey = routeKey ?? location.pathname;
  const content = children !== undefined ? children : outlet;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={activeKey}
        className={`nb-page-transition-view ${className}`.trim()}
        initial={reduceMotion ? false : { opacity: 0.94, y: 8 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: reduceMotion
            ? { duration: 0.01 }
            : { duration: 0.22, ease: TRANSITION_EASE },
        }}
        exit={
          reduceMotion
            ? { opacity: 1, transition: { duration: 0.01 } }
            : { opacity: 0.96, transition: { duration: 0.08, ease: 'linear' } }
        }
      >
        {content}
      </motion.div>
    </AnimatePresence>
  );
}
