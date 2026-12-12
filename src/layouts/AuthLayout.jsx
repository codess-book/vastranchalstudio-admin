import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import photo from '@/assets/login/login-photo.webp';
import { Logo } from '@/components/brand/Logo';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import { env } from '@/config/env';
import { safeRedirect, useAdminAuth } from '@/features/auth/session';

/** The brand's arch, drawn in fine gold lines behind the form. */
function GoldArches({ className }) {
  return (
    <svg viewBox="0 0 400 620" fill="none" aria-hidden="true" className={className}>
      <path
        d="M20 620 V200 A180 180 0 0 1 380 200 V620"
        pathLength="1"
        strokeDasharray="1"
        className="animate-draw stroke-champagne/25"
        strokeWidth="1"
      />
      <path
        d="M46 620 V206 A154 154 0 0 1 354 206 V620"
        pathLength="1"
        strokeDasharray="1"
        className="animate-draw stroke-champagne/12 [animation-delay:300ms]"
        strokeWidth="1"
      />
      <circle
        cx="200"
        cy="20"
        r="2.5"
        className="animate-rise fill-champagne/60 [animation-delay:1.8s]"
      />
    </svg>
  );
}

/**
 * Sign-in screens, editorial style with no boxes: on large screens the
 * model photo fills the left half and the form sits straight on the dark
 * right half, framed by the gold arch. On phones the photo is a band at
 * the top that melts into the dark.
 *
 * The photo is a placeholder (see src/assets/login/CREDITS.md).
 */
export function AuthLayout() {
  const { t } = useTranslation();
  const { isLoggedIn } = useAdminAuth();
  const location = useLocation();
  const [year] = useState(() => new Date().getFullYear());
  // Links from team emails open even when someone is signed in on this computer.
  const fromEmail = ['/invite', '/reset-password'].includes(location.pathname);
  if (isLoggedIn && !fromEmail) {
    return <Navigate to={safeRedirect(location.state?.from)} replace />;
  }

  return (
    <div className="min-h-dvh bg-espresso text-cream lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
      {/* Left: the photo, with the brand line (large screens) */}
      <aside className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
        <img
          src={photo}
          alt=""
          className="absolute inset-0 size-full animate-kenburns object-cover object-[center_16%] brightness-[0.88] saturate-[0.85]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/30 to-espresso/20" />
        <div className="absolute inset-y-0 right-0 w-40 bg-gradient-to-r from-transparent to-espresso" />

        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <div className="self-start">
            <Logo variant="full" tone="light" height={64} />
          </div>
          <div className="max-w-lg">
            <p className="flex animate-rise items-center gap-3 text-[0.6875rem] font-medium tracking-[0.35em] text-champagne uppercase [animation-delay:200ms]">
              <span aria-hidden="true" className="h-px w-10 bg-champagne/70" />
              {t('layout.studioAdmin')}
            </p>
            <h2 className="mt-5 animate-rise font-serif text-5xl leading-[1.05] font-light [animation-delay:350ms] xl:text-6xl">
              {t('authLayout.taglineStart')}{' '}
              <em className="text-champagne">{t('authLayout.taglineEm')}</em>{' '}
              {t('authLayout.taglineEnd')}
            </h2>
            <p className="mt-6 flex animate-rise flex-wrap items-center gap-x-3 gap-y-1 text-sm text-cream/70 [animation-delay:500ms]">
              {t('nav.items.orders.label')}
              <span className="size-1 rounded-full bg-champagne/70" />
              {t('nav.items.products.label')}
              <span className="size-1 rounded-full bg-champagne/70" />
              {t('nav.items.website.label')}
            </p>
          </div>
        </div>
      </aside>

      {/* Right: the form, straight on the dark */}
      <div className="relative isolate flex min-h-dvh flex-col overflow-hidden">
        {/* Soft warm light from the top corner. */}
        <div
          aria-hidden="true"
          className="absolute -top-40 -right-40 -z-10 size-[36rem] rounded-full bg-[radial-gradient(closest-side,rgb(220_192_142/0.14),transparent)]"
        />

        {/* Phones: photo band melting into the dark, logo on top. */}
        <div className="relative h-[34dvh] min-h-56 overflow-hidden lg:hidden">
          <img
            src={photo}
            alt=""
            className="absolute inset-0 size-full object-cover object-[center_18%] brightness-[0.85] saturate-[0.85]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-espresso/30 via-espresso/20 to-espresso" />
          <div className="absolute inset-x-0 bottom-4 flex justify-center">
            <Logo variant="full" tone="light" height={52} />
          </div>
        </div>

        <header className="absolute top-4 right-4 z-10 flex items-center gap-6 lg:static lg:justify-end lg:px-12 lg:pt-8">
          <LanguageSwitch tone="dark" className="bg-espresso/60 backdrop-blur lg:bg-transparent" />
          <a
            href={env.storefrontUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 text-[0.6875rem] lg:inline-flex font-medium tracking-[0.25em] text-cream/55 uppercase transition-colors hover:text-champagne"
          >
            {t('layout.viewWebsite')} <ArrowUpRight className="size-3.5" />
          </a>
        </header>

        {/* Lighter feedback colours on the dark, so errors stay readable. */}
        <main className="relative mx-auto my-auto w-full max-w-sm px-6 py-10 [--color-danger:#ffb4ab] [--color-info:#b8d3f0] [--color-success:#a6dcbd] lg:py-12">
          <GoldArches className="pointer-events-none absolute -top-14 left-1/2 -z-10 w-[30rem] max-w-[calc(100vw+4rem)] -translate-x-1/2" />
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </main>

        <footer className="flex animate-rise flex-col items-center gap-2 px-6 pb-8 text-center text-xs text-cream/45 [animation-delay:900ms]">
          <p className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-champagne/70" />
            {t('authLayout.footer')}
          </p>
          {/* The brand name stays as it is in every language. */}
          {/* eslint-disable-next-line i18next/no-literal-string */}
          <p>© {year} Vastranchal Studio</p>
        </footer>
      </div>
    </div>
  );
}
