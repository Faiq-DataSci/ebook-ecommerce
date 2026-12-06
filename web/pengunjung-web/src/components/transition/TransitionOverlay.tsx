import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { APP_CONFIG } from '../../constants/app.constants';
import { AnimatedTypography } from './AnimatedTypography';
import type { RouteTransitionMeta } from './routeTransitionConfig';

export interface ActiveIntroJob {
  id: number;
  meta: RouteTransitionMeta;
}

interface TransitionOverlayProps {
  activeJob: ActiveIntroJob | null;
  onRevealStart: (jobId: number) => void;
  onTransitionComplete: (jobId: number) => void;
}

export function TransitionOverlay({
  activeJob,
  onRevealStart,
  onTransitionComplete,
}: TransitionOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const headlineStageRef = useRef<HTMLDivElement | null>(null);
  const progressRuleRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onRevealStart,
    onTransitionComplete,
  });

  useEffect(() => {
    callbacksRef.current = {
      onRevealStart,
      onTransitionComplete,
    };
  }, [onRevealStart, onTransitionComplete]);

  // useLayoutEffect sets initial GSAP state before paint so page content never flashes before intro.
  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    const curtain = curtainRef.current;
    const headlineStage = headlineStageRef.current;
    const progressRule = progressRuleRef.current;

    if (!overlay || !curtain || !headlineStage || !progressRule) {
      return;
    }

    if (!activeJob) {
      gsap.set(overlay, { visibility: 'hidden', opacity: 0, pointerEvents: 'none' });
      return;
    }

    const jobId = activeJob.id;

    const ctx = gsap.context(() => {
      const chars = headlineStage.querySelectorAll<HTMLElement>('[data-kinetic-char]');
      const chromeItems = curtain.querySelectorAll<HTMLElement>('[data-transition-chrome]');

      gsap.set(overlay, {
        visibility: 'visible',
        opacity: 1,
        pointerEvents: 'auto',
      });

      gsap.set(curtain, {
        yPercent: 0,
        clipPath: 'inset(0% 0% 0% 0%)',
      });

      gsap.set(headlineStage, {
        yPercent: 0,
        scale: 1,
        opacity: 1,
      });

      gsap.set(chars, {
        yPercent: 115,
        scale: 0.9,
        opacity: 0,
        clipPath: 'inset(0% 0% 100% 0%)',
      });

      gsap.set(chromeItems, {
        y: 16,
        opacity: 0,
      });

      gsap.set(progressRule, {
        scaleX: 0,
        transformOrigin: 'left center',
      });

      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          gsap.set(overlay, {
            visibility: 'hidden',
            opacity: 0,
            pointerEvents: 'none',
          });
          callbacksRef.current.onTransitionComplete(jobId);
        },
      });

      tl.to(
        progressRule,
        {
          scaleX: 1,
          duration: 0.52,
          ease: 'power3.inOut',
        },
        0.04,
      );

      tl.to(
        chromeItems,
        {
          y: 0,
          opacity: 1,
          duration: 0.26,
          stagger: 0.05,
          ease: 'power3.out',
        },
        0.05,
      );

      // Fixed stagger budget keeps entry timing consistent regardless of headline length.
      tl.to(
        chars,
        {
          yPercent: 0,
          scale: 1,
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.36,
          stagger: { amount: 0.16, from: 'start' },
          ease: 'power3.out',
        },
        0.08,
      );

      // Scale headline slightly and lift upward before uncovering the landing page.
      tl.to(
        headlineStage,
        {
          scale: 1.045,
          yPercent: -18,
          duration: 0.28,
          ease: 'power3.inOut',
        },
        0.6,
      );

      tl.to(
        chars,
        {
          yPercent: -108,
          opacity: 0,
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.24,
          stagger: { amount: 0.08, from: 'start' },
          ease: 'power3.in',
        },
        0.62,
      );

      tl.to(
        chromeItems,
        {
          y: -14,
          opacity: 0,
          duration: 0.2,
          ease: 'power2.in',
        },
        0.62,
      );

      // Release pointer lock as soon as the clip-path reveal wipe begins.
      tl.call(
        () => {
          overlay.style.pointerEvents = 'none';
          callbacksRef.current.onRevealStart(jobId);
        },
        undefined,
        0.68,
      );

      tl.to(
        curtain,
        {
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.36,
          ease: 'power3.inOut',
        },
        0.68,
      );
    }, overlay);

    return () => {
      ctx.revert();
    };
  }, [activeJob]);

  return (
    <div
      ref={overlayRef}
      className="nb-page-transition-overlay"
      data-transition-active={activeJob ? 'true' : 'false'}
      aria-hidden="true"
    >
      <div ref={curtainRef} className="nb-page-transition-curtain">
        <div className="nb-page-transition-inner">
          <div className="nb-page-transition-topbar" data-transition-chrome="">
            <span className="nb-page-transition-brand">{APP_CONFIG.BRAND_NAME}</span>
          </div>

          <div ref={headlineStageRef} className="nb-page-transition-stage">
            <AnimatedTypography
              lines={activeJob?.meta.lines ?? []}
              as="div"
              align="left"
              className="nb-page-transition-headline"
            />
          </div>

          <div className="nb-page-transition-footer" data-transition-chrome="">
            <div className="nb-page-transition-rule-track">
              <div ref={progressRuleRef} className="nb-page-transition-rule-fill" />
            </div>
            <div className="nb-page-transition-footer-row">
              <span className="nb-page-transition-meta">DIGITAL EDITION</span>
              <span className="nb-page-transition-meta">{APP_CONFIG.SYSTEM_NAME}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
