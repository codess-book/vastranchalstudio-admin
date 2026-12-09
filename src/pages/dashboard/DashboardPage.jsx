import { Logo } from '@/components/brand/Logo';
import { env } from '@/config/env';

export default function DashboardPage() {
  return (
    <section className="flex min-h-screen flex-col items-center justify-center gap-6 bg-cream">
      <Logo height={64} />
      <h1 className="font-serif text-3xl text-primary">{env.appName}</h1>
    </section>
  );
}
