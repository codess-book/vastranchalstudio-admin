import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/utils/cn';

const tones = {
  error: {
    icon: AlertCircle,
    role: 'alert',
    className: 'border-danger/30 bg-danger/5 text-danger',
  },
  success: {
    icon: CheckCircle2,
    role: 'status',
    className: 'border-success/30 bg-success/5 text-success',
  },
  info: { icon: Info, role: 'status', className: 'border-info/25 bg-info/5 text-info' },
};

/** Form-level message: an API error, a success note or a neutral notice. */
export function FormAlert({ tone = 'error', children, className }) {
  if (!children) return null;
  const { icon: Icon, role, className: toneClass } = tones[tone];
  return (
    <div
      role={role}
      className={cn('flex items-start gap-3 border p-3.5 text-sm', toneClass, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
