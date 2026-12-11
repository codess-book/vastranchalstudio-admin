import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '@/i18n';
import { cn } from '@/utils/cn';

/**
 * English / हिन्दी switch. The whole admin changes at once and the choice is
 * remembered on this device. tone="dark" for the dark sign-in screens.
 */
export function LanguageSwitch({ tone = 'light', className }) {
  const { t, i18n } = useTranslation();
  const dark = tone === 'dark';
  return (
    <div
      role="group"
      aria-label={t('language.label')}
      className={cn(
        'inline-flex h-9 shrink-0 items-center border p-0.5',
        dark ? 'border-cream/20' : 'border-line bg-white',
        className,
      )}
    >
      {LANGUAGES.map((language) => {
        const active = i18n.resolvedLanguage === language.id;
        return (
          <button
            key={language.id}
            type="button"
            lang={language.id}
            aria-pressed={active}
            title={language.label}
            onClick={() => i18n.changeLanguage(language.id)}
            className={cn(
              'h-full min-w-9 px-2 text-xs font-medium transition-colors',
              active
                ? dark
                  ? 'bg-champagne text-espresso'
                  : 'bg-espresso text-cream'
                : dark
                  ? 'text-cream/70 hover:text-cream'
                  : 'text-muted hover:text-ink',
            )}
          >
            <span className="sm:hidden">{language.short}</span>
            <span className="hidden sm:inline">{language.label}</span>
          </button>
        );
      })}
    </div>
  );
}
