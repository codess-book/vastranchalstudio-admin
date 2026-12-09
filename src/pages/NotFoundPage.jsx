import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-semibold tracking-widest text-primary">404</p>
      <h1 className="font-serif text-4xl text-ink">Page not found</h1>
      <p className="max-w-md text-muted">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link to="/" className="mt-2 bg-primary px-6 py-3 text-sm text-white hover:bg-primary-dark">
        Back to home
      </Link>
    </section>
  );
}
