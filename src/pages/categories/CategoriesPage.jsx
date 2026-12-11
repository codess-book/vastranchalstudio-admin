import { ArrowDown, ArrowUp, EyeOff, Home, Plus, Tags } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('categories');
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
          aria-label={t('moveUp', { name: category.label })}
          className="p-1 text-muted hover:text-ink disabled:opacity-25"
        >
          <ArrowUp className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={last || move.isPending}
          aria-label={t('moveDown', { name: category.label })}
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
            ? t('noProducts')
            : live < all
              ? t('productsSomeLive', { count: all, live })
              : t('products', { count: all })}
          {` · /collections/${category.id}`}
        </span>
        <span className="mt-1 flex flex-wrap gap-1">
          {category.onHome && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-light/70 px-2 py-0.5 text-[0.6875rem] font-medium text-gold-dark">
              <Home className="size-3" /> {t('onHome')}
            </span>
          )}
          {!category.visible && (
            <span className="inline-flex items-center gap-1 rounded-full bg-cream-dark px-2 py-0.5 text-[0.6875rem] font-medium text-ink">
              <EyeOff className="size-3" /> {t('hidden')}
            </span>
          )}
          {!category.cover && category.visible && (
            <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[0.6875rem] font-medium text-warning">
              {t('noCover')}
            </span>
          )}
        </span>
      </Link>
      <Button as={Link} to={`/categories/${category.id}`} variant="outline" size="sm">
        {t('common:actions.edit')}
      </Button>
    </li>
  );
}

export default function CategoriesPage() {
  const { t } = useTranslation('categories');
  const { data, isPending } = useCategories();
  const home = (data ?? []).filter((c) => c.onHome);

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button as={Link} to="/categories/new" variant="gold">
            <Plus className="size-4" /> {t('add')}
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
          <EmptyState icon={<Tags />} title={t('empty')} description={t('emptyHelp')} />
        </div>
      ) : (
        <div className="space-y-6">
          <Card
            title={t('home.title')}
            description={t('home.description', { used: home.length, max: HOME_LIMIT })}
          >
            {home.length === 0 ? (
              <p className="text-sm text-muted">{t('home.none')}</p>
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
                title={t(`common:categoryGroups.${group}`)}
                description={t('groupHelp', { menu: group })}
                bodyClassName="p-0"
              >
                {list.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-muted">{t('groupEmpty')}</p>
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
