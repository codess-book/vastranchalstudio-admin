import { env } from '@/config/env';

export default function DashboardPage() {
  return (
    <section className="flex min-h-screen items-center justify-center bg-cream">
      <h1 className="font-serif text-4xl text-primary">{env.appName}</h1>
    </section>
  );
}
