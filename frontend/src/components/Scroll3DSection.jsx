import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll-driven 3D Section Wrapper powered by GSAP ScrollTrigger.
 * - Emerges forward from 3D depth on scroll-in (scale, rotateX, y, opacity).
 * - Recedes smoothly into 3D depth on scroll-out.
 * - Reports active section to navigation when centered in viewport.
 * - Respects prefers-reduced-motion accessibility preference.
 */
export default function Scroll3DSection({ id, onActive, children, className = '' }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      // Active section tracking via ScrollTrigger
      ScrollTrigger.create({
        trigger: outer,
        start: 'top 42%',
        end: 'bottom 42%',
        onEnter: () => onActive && onActive(id),
        onEnterBack: () => onActive && onActive(id),
      });

      if (prefersReduced) return;

      // Scroll-driven 3D entrance (emerge from depth)
      gsap.fromTo(
        inner,
        {
          opacity: 0.35,
          scale: 0.94,
          rotateX: 5,
          y: 36,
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
            start: 'top 92%',
            end: 'top 32%',
            scrub: 0.55,
          },
        }
      );

      // Scroll-driven 3D exit (recede backward into depth)
      gsap.to(inner, {
        opacity: 0.55,
        scale: 0.96,
        rotateX: -3.5,
        transformOrigin: 'center bottom',
        ease: 'none',
        scrollTrigger: {
          trigger: outer,
          start: 'bottom 45%',
          end: 'bottom 5%',
          scrub: 0.55,
        },
      });
    }, outerRef);

    return () => ctx.revert();
  }, [id, onActive]);

  return (
    <section
      id={`section-${id}`}
      ref={outerRef}
      className={`scroll-mt-20 py-10 sm:py-14 border-b border-white/[0.06] last:border-b-0 ${className}`}
      style={{ perspective: '1400px' }}
    >
      <div ref={innerRef} style={{ transformStyle: 'preserve-3d', willChange: 'transform, opacity' }}>
        {children}
      </div>
    </section>
  );
}
