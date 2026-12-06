import { createContext, useContext } from 'react';
import type { RouteTransitionMeta } from './routeTransitionConfig';

export type TransitionPhase = 'idle' | 'intro' | 'revealing';

export interface PageTransitionContextValue {
  isIntroActive: boolean;
  phase: TransitionPhase;
  activeMeta: RouteTransitionMeta | null;
}

export const PageTransitionContext =
  createContext<PageTransitionContextValue | null>(null);

export function usePageTransition(): PageTransitionContextValue {
  const ctx = useContext(PageTransitionContext);
  if (!ctx) {
    throw new Error(
      'usePageTransition must be used within a PageTransitionProvider.',
    );
  }
  return ctx;
}
