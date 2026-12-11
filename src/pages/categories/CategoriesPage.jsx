import { ArrowDown, ArrowUp, EyeOff, Home, Plus, Tags } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ArchPreview } from '@/components/categories/ArchPreview';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  GROUPS,
  HOME_LIMIT,
  useCategories,
  useMoveCategory,
} from '@/features/categories/categoriesApi';
import { cn } from '@/utils/cn';

function CategoryRow({ category, first, last }) {
  const move = useMoveCategory();
  const go = (by) =>
    move.mutate({ id: category.id, by }, { onError: (e) => toast.error(e.message) });
  const { all, live } = category.products;

  return (
    <li className="flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
      <span className="flex flex-col">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={first || move.isPending}
          aria-label={`Move ${category.label} up`}
          className="p-1 text-muted hover:text-ink disabled:opacity-25"
        >
          <ArrowUp className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={last || move.isPending}
          aria-label={`Move ${category.label} down`}
          className="p-1 text-muted hover:text-ink disabled:opacity-25"
        >
          <ArrowDown className="size-4" />
        </button>
      </span>
      <ArchPreview
        image={category.cover}
        size="sm"
        className={cn(!category.visible && 'opacity-50')}
      />
      <Link to={`/categories/${category.id}`} className="group min-w-0 flex-1">
        <span className="block font-medium text-ink group-hover:text-gold-dark group-hover:underline">
          {category.label}
        </span>
        <span className="block text-xs text-muted">
          {all === 0
            ? 'No products yet'
            : `${all} ${all === 1 ? 'product' : 'products'}${live < all ? ` (${live} live)` : ''}`}
          {' · '}/collections/{category.id}
        </span>
        <span className="mt-1 flex flex-wrap gap-1">
          {category.onHome && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-light/70 px-2 py-0.5 text-[0.6875rem] font-medium text-gold-dark">
              <Home className="size-3" /> On home page
            </span>
          )}
          {!category.visible && (
            <span className="inline-flex items-center gap-1 rounded-full bg-cream-dark px-2 py-0.5 text-[0.6875rem] font-medium text-ink">
              <EyeOff className="size-3" /> Hidden
            </span>
          )}
          {!category.cover && category.visible && (
            <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[0.6875rem] font-medium text-warning">
              No cover photo
            </span>
          )}
        </span>
      </Link>
      <Button as={Link} to={`/categories/${category.id}`} variant="outline" size="sm">
        Edit
      </Button>
    </li>
  );
}

export default function CategoriesPage() {
  const { data, isPending } = useCategories();
  const home = (data ?? []).filter((c) => c.onHome);

  return (
    <>
      <PageHeader
        title="Categories"
        description="Your website menu, the moving category names and “Shop by category” on the home page are all built from this list, in this order."
        actions={
          <Button as={Link} to="/categories/new" variant="gold">
            <Plus className="size-4" /> Add category
          </Button>
        }
      />

      {isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-72" />
        </div>
      ) : data.length === 0 ? (
        <div className="border border-line bg-white">
          <EmptyState
            icon={<Tags />}
            title="No categories yet"
            description="Add your first category, like Sarees or Dresses, so products have a home."
          />
        </div>
      ) : (
        <div className="space-y-6">
          <Card
            title="Shop by category, on the home page"
            description={`${home.length} of ${HOME_LIMIT} spots used. Open a category and tick “Show on the home page” to add it.`}
          >
            {home.length === 0 ? (
              <p className="text-sm text-muted">
                No categories on the home page yet, so the section is hidden.
              </p>
            ) : (
              <ul className="flex gap-4 overflow-x-auto pt-2 pb-1">
                {home.map((c) => (
                  <li key={c.id} className="shrink-0">
                    <Link to={`/categories/${c.id}`}>
                      <ArchPreview image={c.cover} label={c.label} className="w-28" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {GROUPS.map((group) => {
            const list = data.filter((c) => c.group === group);
            return (
              <Card
                key={group}
                title={`${group} wear`}
                description={`The “${group}” menu on the website, top to bottom. Use the arrows to change the order.`}
                bodyClassName="p-0"
              >
                {list.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-muted">
                    No {group.toLowerCase()} categories.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {list.map((c, i) => (
                      <CategoryRow
                        key={c.id}
                        category={c}
                        first={i === 0}
                        last={i === list.length - 1}
                      />
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
