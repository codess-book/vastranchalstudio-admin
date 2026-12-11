import { PackageSearch, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { StoredImage } from '@/components/media/StoredImage';
import { ProductActions } from '@/components/products/ProductActions';
import { PriceCell, ProductStatusBadge, StockCell } from '@/components/products/ProductBits';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { usePageParam } from '@/lib/usePageParam';
import { SearchBox } from '@/components/ui/SearchBox';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCategories } from '@/features/categories/categoriesApi';
import { useProducts } from '@/features/products/productsApi';
import { cn } from '@/utils/cn';
import { timeAgo } from '@/utils/format';

/** Words in products:tabs.<count> and products:stockFilters.<id || 'any'>. */
const TABS = [
  { id: '', count: 'all' },
  { id: 'active', count: 'active' },
  { id: 'draft', count: 'draft' },
  { id: 'hidden', count: 'hidden' },
];

const STOCK_FILTERS = ['', 'low', 'out'];

function ListSkeleton() {
  return (
    <div className="divide-y divide-line border border-line bg-white" aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="h-16 w-12" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ProductsPage() {
  const { t } = useTranslation('products');
  const [params, setParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const { data: categories } = useCategories();
  const filters = {
    q: params.get('q') ?? '',
    category: params.get('category') ?? '',
    status: params.get('status') ?? '',
    stock: params.get('stock') ?? '',
    page,
  };
  const { data, isPending, isFetching, isPlaceholderData } = useProducts(filters);
  const filtered = Boolean(filters.q || filters.category || filters.stock);

  const setFilter = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('page');
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === 'q' },
    );

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button as={Link} to="/products/new" variant="gold">
            <Plus className="size-4" /> {t('add')}
          </Button>
        }
      />

      {/* Status tabs */}
      <div
        role="tablist"
        aria-label={t('tabsLabel')}
        className="-mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0"
      >
        {TABS.map((tab) => {
          const selected = filters.status === tab.id;
          return (
            <button
              key={tab.id || 'all'}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setFilter('status', tab.id)}
              className={cn(
                '-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm whitespace-nowrap transition-colors',
                selected
                  ? 'border-gold font-medium text-ink'
                  : 'border-transparent text-muted hover:text-ink',
              )}
            >
              {t(`tabs.${tab.count}`)}
              {data && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-xs tabular-nums',
                    selected ? 'bg-espresso text-cream' : 'bg-cream-dark text-muted',
                  )}
                >
                  {data.counts[tab.count]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filters: one row */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox
          value={filters.q}
          onChange={(q) => setFilter('q', q)}
          placeholder={t('search.placeholder')}
          label={t('search.label')}
        />
        <Select
          aria-label={t('filters.category')}
          value={filters.category}
          onChange={(e) => setFilter('category', e.target.value)}
          className="sm:w-56"
        >
          <option value="">{t('filters.allCategories')}</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t('filters.stock')}
          value={filters.stock}
          onChange={(e) => setFilter('stock', e.target.value)}
          className="sm:w-60"
        >
          {STOCK_FILTERS.map((id) => (
            <option key={id} value={id}>
              {t(`stockFilters.${id || 'any'}`)}
            </option>
          ))}
        </Select>
        {filtered && (
          <button
            type="button"
            onClick={() =>
              setParams(filters.status ? { status: filters.status } : {}, { replace: true })
            }
            className="inline-flex items-center gap-1.5 self-start text-sm text-gold-dark hover:underline sm:self-center"
          >
            <X className="size-4" /> {t('filters.clear')}
          </button>
        )}
      </div>

      {isPending ? (
        <ListSkeleton />
      ) : data.items.length === 0 ? (
        <div className="border border-line bg-white">
          {data.total === 0 ? (
            <EmptyState
              icon={<PackageSearch />}
              title={t('empty.none')}
              description={t('empty.noneHelp')}
              action={
                <Button as={Link} to="/products/new" variant="gold">
                  <Plus className="size-4" /> {t('add')}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<PackageSearch />}
              title={t('empty.noMatch')}
              description={t('empty.noMatchHelp')}
              action={
                <Button variant="outline" onClick={() => setParams({}, { replace: true })}>
                  {t('filters.clear')}
                </Button>
              }
            />
          )}
        </div>
      ) : (
        <div
          className={cn(
            'border border-line bg-white shadow-card transition-opacity',
            isPlaceholderData && isFetching && 'opacity-60',
          )}
        >
          <p className="border-b border-line px-5 py-3 text-xs text-muted" aria-live="polite">
            {t('count', { count: data.pagination.total })}
          </p>

          {/* Wide screens: table */}
          <table className="hidden w-full text-sm lg:table">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="px-5 py-2.5 font-medium">{t('table.product')}</th>
                <th className="px-3 py-2.5 font-medium">{t('table.price')}</th>
                <th className="px-3 py-2.5 font-medium">{t('table.stock')}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t('table.sold')}</th>
                <th className="px-3 py-2.5 font-medium">{t('table.status')}</th>
                <th className="px-5 py-2.5">
                  <span className="sr-only">{t('table.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((product) => (
                <tr key={product.id} className="group hover:bg-cream/50">
                  <td className="px-5 py-3">
                    <Link to={`/products/${product.id}`} className="flex items-center gap-4">
                      <StoredImage
                        src={product.image}
                        loading="lazy"
                        className="h-16 w-12 shrink-0 object-cover object-top"
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 font-medium text-ink group-hover:text-gold-dark group-hover:underline">
                          {product.name}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {`${product.categoryLabel ?? t('common:noCategory')} · ${t('edited', { when: timeAgo(product.updatedAt) })}`}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <PriceCell price={product.price} mrp={product.mrp} />
                  </td>
                  <td className="px-3 py-3">
                    <StockCell stock={product.stock} />
                  </td>
                  <td className="px-3 py-3 text-right text-ink tabular-nums">{product.sold30}</td>
                  <td className="px-3 py-3">
                    <ProductStatusBadge status={product.status} />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        to={`/products/${product.id}`}
                        className="px-2 py-1 text-xs font-medium tracking-[0.12em] text-gold-dark uppercase hover:underline"
                      >
                        {t('common:actions.edit')}
                      </Link>
                      <ProductActions product={product} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phones and tablets: cards */}
          <ul className="divide-y divide-line lg:hidden">
            {data.items.map((product) => (
              <li key={product.id} className="flex gap-4 p-4">
                <Link to={`/products/${product.id}`} className="shrink-0">
                  <StoredImage
                    src={product.image}
                    loading="lazy"
                    className="h-24 w-18 object-cover object-top"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/products/${product.id}`}
                      className="line-clamp-2 text-sm font-medium text-ink"
                    >
                      {product.name}
                    </Link>
                    <ProductActions product={product} className="-mt-1.5 -mr-2" />
                  </div>
                  <p className="text-xs text-muted">
                    {product.categoryLabel ?? t('common:noCategory')}
                  </p>
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                    <PriceCell price={product.price} mrp={product.mrp} />
                    <ProductStatusBadge status={product.status} />
                  </div>
                  <div className="mt-2">
                    <StockCell stock={product.stock} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pagination pagination={data.pagination} onPageChange={setPage} noun="products" />
        </div>
      )}
    </>
  );
}
