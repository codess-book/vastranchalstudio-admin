import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col items-center px-6 py-20 text-center">
      <p className="text-xs font-semibold tracking-[0.3em] text-gold-dark">404</p>
      <h1 className="mt-3 font-serif text-4xl text-ink">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-md text-sm text-muted">{t('notFound.text')}</p>
      <Button as={Link} to="/" className="mt-8">
        {t('actions.backToDashboard')}
      </Button>
    </section>
  );
}
