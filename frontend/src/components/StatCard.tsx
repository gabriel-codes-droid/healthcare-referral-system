import { useLayoutEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';

type StatCardProps = {
  title: string;
  value: string;
  icon: LucideIcon;
};

export default function StatCard({ title, value, icon: Icon }: StatCardProps) {
  const number = useRef<HTMLElement>(null);
  const shown = useRef(0);

  // Count to the new value. Written straight to the element so the page does not re-render every frame.
  useLayoutEffect(() => {
    const element = number.current;
    const target = Number(value);
    if (!element || !Number.isFinite(target)) return;
    const from = shown.current;
    if (from === target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shown.current = target;
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / 700);
      shown.current = Math.round(from + (target - from) * (1 - (1 - progress) ** 3));
      element.textContent = String(shown.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    tick(start);
    return () => {
      cancelAnimationFrame(frame);
      element.textContent = value;
    };
  }, [value]);

  return (
    <article className="stat-card">
      <div className="stat-top">
        <Icon size={18} aria-hidden="true" />
        <span>{title}</span>
      </div>
      <strong className="stat-value" ref={number}>{value}</strong>
    </article>
  );
}
