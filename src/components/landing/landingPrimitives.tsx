import React, { useEffect, useRef, useState } from 'react';
import { School } from 'lucide-react';

export function getInitials(name: string): string {
  const clean = name.replace(/,.*$/, '').replace(/\b(M|S|H|Drs|Hj)\./g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function formatNoBreakClass(text: string): string {
  // Prevent Roman-numeral class codes like "IX-A" or "VII-B" from splitting across lines
  return text.replace(/\b(VII|VIII|IX)-([A-Z])\b/g, '$1\u2011$2');
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function useInViewOnce<T extends Element>(threshold = 0.01) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    let done = false;
    let rafId = 0;

    const reveal = () => {
      if (done) return;
      done = true;
      setVisible(true);
      observer.disconnect();
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
    };

    const checkPosition = () => {
      rafId = 0;
      if (done) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 250) {
        reveal();
      }
    };

    const scheduleCheck = () => {
      if (done || rafId) return;
      rafId = window.requestAnimationFrame(checkPosition);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight + 250)) {
          reveal();
        }
      },
      { threshold, rootMargin: '250px 0px 250px 0px' }
    );

    observer.observe(el);
    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck, { passive: true });
    checkPosition();

    return () => {
      done = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
    };
  }, [threshold]);

  return { ref, visible };
}

export const AnimatedNumber: React.FC<{
  value: number;
  startFrom?: number;
  durationMs?: number;
  formatter?: (val: number) => string;
}> = ({ value, startFrom = 0, durationMs = 760, formatter }) => {
  const { ref, visible } = useInViewOnce<HTMLSpanElement>(0.01);
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (!visible || prefersReducedMotion()) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const from = Math.min(startFrom, value);
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (value - from) * eased);
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setDisplay(from);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visible, value, startFrom, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {formatter ? formatter(display) : display}
    </span>
  );
};

export const AnimatedSignature: React.FC = () => {
  const { ref, visible } = useInViewOnce<SVGSVGElement>(0.01);

  return (
    <svg
      ref={ref}
      viewBox="0 0 180 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-36 h-12 text-ocean shrink-0"
    >
      <path
        d="M12 40C24 14 32 10 30 38C29 44 42 18 52 16C58 15 48 39 58 38C70 37 78 24 88 26C95 27 89 37 100 36C116 35 138 28 166 24"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        className={`signature-path ${visible ? 'signature-path-drawn' : ''}`}
      />
      <path
        d="M22 46C60 41 110 38 154 39"
        stroke="#EAB308"
        strokeWidth="1.8"
        strokeLinecap="round"
        pathLength={100}
        className={`signature-path ${visible ? 'signature-underline-drawn' : ''}`}
      />
    </svg>
  );
};

export const RevealSection: React.FC<{
  id?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ id, className = '', children }) => {
  const { ref, visible } = useInViewOnce<HTMLElement>(0.01);

  return (
    <section
      ref={ref}
      id={id}
      className={`scroll-mt-16 ${className} transition-[opacity,transform] duration-500 ease-out print:opacity-100 print:translate-y-0 motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-95 translate-y-2'
      }`}
    >
      {children}
    </section>
  );
};

export const StaggerGrid: React.FC<{
  className?: string;
  staggerMs?: number;
  children: React.ReactNode;
}> = ({ className = '', staggerMs = 70, children }) => {
  const { ref, visible } = useInViewOnce<HTMLDivElement>(0.01);
  const items = React.Children.toArray(children);

  return (
    <div ref={ref} className={className}>
      {items.map((child, idx) => (
        <div
          key={idx}
          style={{ transitionDelay: visible ? `${idx * staggerMs}ms` : '0ms' }}
          className={`h-full transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] print:opacity-100 print:translate-y-0 motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
            visible ? 'opacity-100 translate-y-0' : 'opacity-95 translate-y-2'
          }`}
        >
          {child}
        </div>
      ))}
    </div>
  );
};

export interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
  fallbackClassName?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt = '',
  loading = 'lazy',
  decoding = 'async',
  referrerPolicy = 'no-referrer',
  className = '',
  fallbackLabel,
  fallbackClassName = '',
  onError,
  ...rest
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    const label = fallbackLabel || 'SMPN 8';
    return (
      <div
        role="img"
        aria-label={alt || label}
        className={`flex flex-col items-center justify-center gap-1.5 bg-[#E9EFF6] text-ocean/70 select-none ${className} ${fallbackClassName}`}
      >
        <School className="w-6 h-6 shrink-0 opacity-70" aria-hidden="true" />
        <span className="font-heading text-xs font-bold tracking-tight text-ocean/80 px-2 text-center truncate max-w-full">
          {label}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      referrerPolicy={referrerPolicy}
      className={className}
      onError={(e) => {
        setHasError(true);
        onError?.(e);
      }}
      {...rest}
    />
  );
};
