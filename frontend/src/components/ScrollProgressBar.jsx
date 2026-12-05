import React, { useEffect, useState } from 'react';

/**
 * Subtle top scroll progress bar driven by document scroll position.
 */
export default function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setProgress(pct);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div className="fixed top-16 left-0 right-0 h-[2px] z-30 bg-white/[0.04] pointer-events-none">
      <div
        className="h-full bg-gradient-to-r from-violet-500 via-purple-400 to-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)] transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
