import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll-driven 3D Section Wrapper powered by GSAP ScrollTrigger.
 * Uses two separate nested wrappers (enterRef + exitRef) so entrance and exit
 * timelines never collide on the same DOM node:
 * - Before entering viewport: opacity 0, scaled back in 3D depth.
 * - Active in viewport: opacity 1, scale 1, rotateX 0.
 * - Leaving top of viewport: fades completely to opacity 0 while receding in 3D.
 * - Scrolling upwards reverses both scrubbed timelines smoothly.
 */
export default function Scroll3DSection({ id, onActive, children, className = '' }) {
  const outerRef = useRef(null);
  const enterRef = useRef(null);
  const exitRef = useRef(null);

  useEffect(() => {
    const outer = outerRef.current;
    const enterEl = enterRef.current;
    const exitEl = exitRef.current;
    if (!outer || !enterEl || !exitEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      // Active section tracking for Top Nav & Sticky Sidebar
      ScrollTrigger.create({
        trigger: outer,
        start: 'top 45%',
        end: 'bottom 45%',
        onEnter: () => onActive && onActive(id),
        onEnterBack: () => onActive && onActive(id),
      });

      if (prefersReduced) return;

      // 1. Entrance timeline (emerge forward from 3D depth)
      gsap.fromTo(
        enterEl,
        {
          opacity: 0,
          scale: 0.92,
          rotateX: 7,
          y: 42,
          transformPerspective: 1400,
          transformOrigin: 'center top',
        },
        {
          opacity: 1,
          scale: 1,
          rotateX: 0,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: outer,
            start: 'top 95%',
            end: 'top 38%',
            scrub: 0.4,
            invalidateOnRefresh: true,
          },
        }
      );

      // 2. Exit timeline (recede backward and fade out completely)
      gsap.fromTo(
        exitEl,
        {
          opacity: 1,
          scale: 1,
          rotateX: 0,
          y: 0,
          transformPerspective: 1400,
          transformOrigin: 'center bottom',
        },
        {
          opacity: 0,
          scale: 0.92,
          rotateX: -6,
          y: -32,
          ease: 'none',
          scrollTrigger: {
            trigger: outer,
            start: 'bottom 42%',
            end: 'bottom 6%',
            scrub: 0.4,
            invalidateOnRefresh: true,
          },
        }
      );
    }, outerRef);

    // Keep ScrollTrigger positions accurate as dynamic tables/charts load
    const ro = new ResizeObserver(() => {
      ScrollTrigger.refresh();
    });
    ro.observe(outer);

    return () => {
      ro.disconnect();
      ctx.revert();
    };
  }, [id, onActive]);

  return (
    <section
      id={`section-${id}`}
      ref={outerRef}
      className={`scroll-mt-20 min-h-[82vh] py-10 sm:py-14 overflow-hidden border-b border-white/[0.06] last:border-b-0 ${className}`}
      style={{ perspective: '1400px' }}
    >
      <div ref={enterRef} style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}>
        <div ref={exitRef} style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}>
          {children}
        </div>
      </div>
    </section>
  );
}
