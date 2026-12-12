import { Trans, useTranslation } from 'react-i18next';

/** Eyebrow, serif title (with an <em> in gold) and intro of the sign-in screens. */
export function AuthHeading({ eyebrow, titleKey, values, children }) {
  const { t } = useTranslation('auth');
  return (
    <>
      <p className="flex animate-rise items-center gap-3 text-[0.6875rem] font-medium tracking-[0.35em] text-champagne uppercase [animation-delay:150ms]">
        <span aria-hidden="true" className="h-px w-8 bg-champagne/70" />
        {eyebrow}
      </p>
      <h1 className="mt-4 animate-rise font-serif text-[2.75rem] leading-[1.05] font-light text-cream [animation-delay:250ms]">
        <Trans
          t={t}
          i18nKey={titleKey}
          values={values}
          components={{ em: <em className="text-champagne" /> }}
        />
      </h1>
      {children && (
        <div className="mt-3 animate-rise text-sm leading-relaxed text-cream/60 [animation-delay:350ms]">
          {children}
        </div>
      )}
    </>
  );
}
