import { forwardRef, useCallback, useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export interface AnimatedTypographyProps {
  /** Single headline string (supports newline characters for controlled breaks). */
  text?: string;
  /** Explicit editorial line breaks. Takes precedence over `text`. */
  lines?: readonly string[];
  as?: 'h1' | 'h2' | 'p' | 'div';
  align?: 'left' | 'center';
  className?: string;
  /** Enable standalone GSAP reveal when used outside TransitionOverlay. */
  autoPlay?: boolean;
  /** Changing this key replays standalone animation when `autoPlay` is true. */
  triggerKey?: string | number;
  staggerAmount?: number;
  duration?: number;
  delay?: number;
}

export const AnimatedTypography = forwardRef<HTMLElement, AnimatedTypographyProps>(
  function AnimatedTypography(
    {
      text,
      lines,
      as = 'div',
      align = 'left',
      className = '',
      autoPlay = false,
      triggerKey,
      staggerAmount = 0.18,
      duration = 0.42,
      delay = 0,
    },
    forwardedRef,
  ) {
    const internalRef = useRef<HTMLElement | null>(null);
    const prefersReducedMotion = usePrefersReducedMotion();

    const resolvedLines = useMemo<readonly string[]>(() => {
      if (lines && lines.length > 0) {
        return lines;
      }
      if (!text) {
        return [];
      }
      return text
        .split('\n')
        .map((segment) => segment.trim())
        .filter(Boolean);
    }, [lines, text]);

    const accessibleText = useMemo(
      () => resolvedLines.join(' '),
      [resolvedLines],
    );

    const assignRef = useCallback(
      (node: HTMLElement | null) => {
        internalRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef],
    );

    useEffect(() => {
      if (!autoPlay || !internalRef.current) {
        return;
      }

      const container = internalRef.current;

      if (prefersReducedMotion) {
        const chars = container.querySelectorAll<HTMLElement>('[data-kinetic-char]');
        gsap.set(chars, { clearProps: 'transform,opacity,clipPath' });
        return;
      }

      const ctx = gsap.context(() => {
        const chars = container.querySelectorAll<HTMLElement>('[data-kinetic-char]');
        if (chars.length === 0) return;

        gsap.fromTo(
          chars,
          {
            yPercent: 112,
            scale: 0.92,
            opacity: 0,
            clipPath: 'inset(0% 0% 100% 0%)',
          },
          {
            yPercent: 0,
            scale: 1,
            opacity: 1,
            clipPath: 'inset(0% 0% 0% 0%)',
            duration,
            delay,
            stagger: { amount: staggerAmount, from: 'start' },
            ease: 'power3.out',
            clearProps: 'willChange',
          },
        );
      }, container);

      return () => {
        ctx.revert();
      };
    }, [
      autoPlay,
      delay,
      duration,
      prefersReducedMotion,
      resolvedLines,
      staggerAmount,
      triggerKey,
    ]);

    const rootClassName =
      `nb-kinetic-type nb-kinetic-type--${align} ${className}`.trim();

    const content = resolvedLines.map((line, lineIndex) => {
      const words = line.trim().split(/\s+/).filter(Boolean);

      return (
        <span
          key={`${lineIndex}-${line}`}
          className="nb-kinetic-line-mask"
          data-kinetic-line=""
          aria-hidden="true"
        >
          <span className="nb-kinetic-line-inner">
            {words.map((word, wordIndex) => (
              <span
                key={`${lineIndex}-${wordIndex}-${word}`}
                className="nb-kinetic-word"
                data-kinetic-word=""
              >
                {Array.from(word).map((char, charIndex) => (
                  <span
                    key={`${lineIndex}-${wordIndex}-${charIndex}`}
                    className="nb-kinetic-char"
                    data-kinetic-char=""
                  >
                    {char}
                  </span>
                ))}
              </span>
            ))}
          </span>
        </span>
      );
    });

    switch (as) {
      case 'h1':
        return (
          <h1 ref={assignRef} className={rootClassName} aria-label={accessibleText}>
            {content}
          </h1>
        );
      case 'h2':
        return (
          <h2 ref={assignRef} className={rootClassName} aria-label={accessibleText}>
            {content}
          </h2>
        );
      case 'p':
        return (
          <p ref={assignRef} className={rootClassName} aria-label={accessibleText}>
            {content}
          </p>
        );
      default:
        return (
          <div ref={assignRef} className={rootClassName} aria-label={accessibleText}>
            {content}
          </div>
        );
    }
  },
);
