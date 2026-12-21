import type { LucideIcon } from 'lucide-react';

type StatCardProps = {
  title: string;
  value: string;
  icon: LucideIcon;
};

export default function StatCard({ title, value, icon: Icon }: StatCardProps) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <Icon size={18} aria-hidden="true" />
        <span>{title}</span>
      </div>
      <strong className="stat-value">{value}</strong>
    </article>
  );
}
