import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { env } from '@/config/env';

// Shown when a route throws while rendering or loading (including failed chunk loads).
export function RouteErrorPage() {
  const error = useRouteError();
  const title = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Something went wrong';

  return (
    <section className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-serif text-4xl text-ink">{title}</h1>
      <p className="max-w-md text-muted">Please refresh the page or try again in a moment.</p>
      {env.isDev && error instanceof Error && (
        <pre className="max-w-2xl overflow-auto bg-white p-4 text-left text-xs text-red-700">
          {error.stack}
        </pre>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bg-primary px-6 py-3 text-sm text-white hover:bg-primary-dark"
        >
          Refresh
        </button>
        <Link to="/" className="border border-primary px-6 py-3 text-sm text-primary">
          Go home
        </Link>
      </div>
    </section>
  );
}
