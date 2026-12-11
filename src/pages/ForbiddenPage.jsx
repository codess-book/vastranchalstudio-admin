import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { useAdminAuth } from '@/features/auth/session';

/** Shown inside the layout when a role opens a page it can't use. */
export default function ForbiddenPage() {
  const { t } = useTranslation();
  const { user } = useAdminAuth();
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-cream-dark text-gold-dark">
        <Lock className="size-6" />
      </span>
      <h1 className="mt-5 font-serif text-3xl text-ink">{t('forbidden.title')}</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        {t('forbidden.text', {
          role: t(`roles.${user?.role}.label`, { defaultValue: t('roles.member') }),
        })}
      </p>
      <Button as={Link} to="/" className="mt-8">
        {t('actions.backToDashboard')}
      </Button>
    </div>
  );
}
