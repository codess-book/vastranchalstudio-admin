import { cn } from '@/utils/cn';

const TAGS = [
  { key: 'isTop', label: 'Top', className: 'bg-gold-light/70 text-gold-dark', money: true },
  { key: 'isRepeat', label: 'Repeat', className: 'bg-success/10 text-success' },
  { key: 'isNew', label: 'New', className: 'bg-info/10 text-info' },
  { key: 'codOff', label: 'COD off', className: 'bg-warning/10 text-warning' },
];

/** Small labels: Top / Repeat / New / COD off. "Top" only for people who see sales. */
export function CustomerTags({ customer, showMoney, className }) {
  const tags = TAGS.filter((t) => customer[t.key] && (showMoney || !t.money));
  if (tags.length === 0) return null;
  return (
    <span className={cn('inline-flex flex-wrap gap-1', className)}>
      {tags.map((t) => (
        <span
          key={t.key}
          className={cn('rounded-full px-2 py-0.5 text-[0.6875rem] font-medium', t.className)}
        >
          {t.label}
        </span>
      ))}
    </span>
  );
}
