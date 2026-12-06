import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import {
  PageTransitionContext,
  type PageTransitionContextValue,
  type TransitionPhase,
} from './pageTransitionContext';
import { resolveRouteTransitionMeta } from './routeTransitionConfig';
import { TransitionOverlay, type ActiveIntroJob } from './TransitionOverlay';
import {
  getPrefersReducedMotion,
  usePrefersReducedMotion,
} from './usePrefersReducedMotion';

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const prefersReducedMotion = usePrefersReducedMotion();

  // Trigger the full-screen kinetic intro once on initial website entry only.
  const [introJob, setIntroJob] = useState<ActiveIntroJob | null>(() => {
    if (getPrefersReducedMotion()) {
      return null;
    }
    return {
      id: 1,
      meta: resolveRouteTransitionMeta(location),
    };
  });

  const [phase, setPhase] = useState<TransitionPhase>(() =>
    getPrefersReducedMotion() ? 'idle' : 'intro',
  );

  // Immediately clear the intro if the user enables reduced motion mid-flight.
  useEffect(() => {
    if (!prefersReducedMotion) return;
    const rafId = window.requestAnimationFrame(() => {
      setIntroJob(null);
      setPhase('idle');
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const handleRevealStart = useCallback((jobId: number) => {
    setPhase((prev) => (prev === 'intro' && jobId === 1 ? 'revealing' : prev));
  }, []);

  const handleTransitionComplete = useCallback((jobId: number) => {
    setIntroJob((current) => (current?.id === jobId ? null : current));
    setPhase('idle');
  }, []);

  const effectiveJob = prefersReducedMotion ? null : introJob;
  const effectivePhase: TransitionPhase = effectiveJob ? phase : 'idle';

  const contextValue = useMemo<PageTransitionContextValue>(
    () => ({
      isIntroActive: effectiveJob !== null,
      phase: effectivePhase,
      activeMeta: effectiveJob?.meta ?? null,
    }),
    [effectiveJob, effectivePhase],
  );

  return (
    <PageTransitionContext.Provider value={contextValue}>
      {children}
      <TransitionOverlay
        activeJob={effectiveJob}
        onRevealStart={handleRevealStart}
        onTransitionComplete={handleTransitionComplete}
      />
      {effectiveJob && (
        <div className="nb-sr-only" role="status" aria-live="polite" aria-atomic="true">
          {effectiveJob.meta.headline}
        </div>
      )}
    </PageTransitionContext.Provider>
  );
}
