import './Badge.css';

interface BadgeProps {
  label: string;
  tone: 'success' | 'warning';
}

export function Badge({ label, tone }: BadgeProps) {
  return <span className={`badge badge--${tone}`}>{label}</span>;
}
