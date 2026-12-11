import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ROLES } from '@/config/permissions';
import { useAdminAuth } from '@/features/auth/session';

/** Shown inside the layout when a role opens a page it can't use. */
export default function ForbiddenPage() {
  const { user } = useAdminAuth();
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-cream-dark text-gold-dark">
        <Lock className="size-6" />
      </span>
      <h1 className="mt-5 font-serif text-3xl text-ink">You don’t have access to this</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        Your role ({ROLES[user?.role]?.label ?? 'team member'}) can’t open this page. If you need
        it, ask the store owner to change your role under Team.
      </p>
      <Button as={Link} to="/" className="mt-8">
        Back to dashboard
      </Button>
    </div>
  );
}
