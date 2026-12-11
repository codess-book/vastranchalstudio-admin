import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

const TAGS = [
  { key: 'isTop', className: 'bg-gold-light/70 text-gold-dark', money: true },
  { key: 'isRepeat', className: 'bg-success/10 text-success' },
  { key: 'isNew', className: 'bg-info/10 text-info' },
  { key: 'codOff', className: 'bg-warning/10 text-warning' },
];

/** Small labels: Top / Repeat / New / COD off. "Top" only for people who see sales. */
export function CustomerTags({ customer, showMoney, className }) {
  const { t } = useTranslation('customers');
  const tags = TAGS.filter((tag) => customer[tag.key] && (showMoney || !tag.money));
  if (tags.length === 0) return null;
  return (
    <span className={cn('inline-flex flex-wrap gap-1', className)}>
      {tags.map((tag) => (
        <span
          key={tag.key}
          className={cn('rounded-full px-2 py-0.5 text-[0.6875rem] font-medium', tag.className)}
        >
          {t(`tags.${tag.key}`)}
        </span>
      ))}
    </span>
  );
}
