import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ExternalLink, Eye, EyeOff, MapPin, PackageX, PencilLine } from 'lucide-react';
import { useEffect } from 'react';
import { FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { PhotoManager } from '@/components/products/PhotoManager';
import { PriceHelper } from '@/components/products/PriceHelper';
import { ProductActions } from '@/components/products/ProductActions';
import { ProductStatusBadge } from '@/components/products/ProductBits';
import { ProductCardPreview, WhereItShows } from '@/components/products/ProductPreview';
import { SizesStock } from '@/components/products/SizesStock';
import { SpecsEditor } from '@/components/products/SpecsEditor';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  BADGES,
  findCategory,
  COLORS,
  discountPercent,
  gstRateFor,
  PHOTO_RULES,
  SIZE_SETS,
} from '@/config/catalog';
import { env } from '@/config/env';
import { apiFieldError, fieldError } from '@/i18n';
import { GROUPS, useCategories } from '@/features/categories/categoriesApi';
import { emptyProduct, productSchema } from '@/features/products/productSchema';
import {
  PRODUCT_STATUSES,
  slugify,
  storefrontLink,
  useProduct,
  useSaveProduct,
} from '@/features/products/productsApi';
import { cn } from '@/utils/cn';
import { formatPrice, timeAgo } from '@/utils/format';

const STATUS_ICONS = { active: Eye, draft: PencilLine, hidden: EyeOff };

/** A numbered block of the form, with where its content shows on the website. */
function FormSection({ title, where, children, id }) {
  return (
    <section aria-labelledby={`${id}-title`} className="border border-line bg-white shadow-card">
      <header className="border-b border-line px-5 py-4 sm:px-6">
        <h2 id={`${id}-title`} className="text-base font-medium text-ink">
          {title}
        </h2>
        {where && (
          <p className="mt-1 flex gap-1.5 text-xs leading-relaxed text-muted">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold-dark" />
            <span>{where}</span>
          </p>
        )}
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function PriceSummary({ price, mrp }) {
  const { t } = useTranslation('products');
  if (!Number.isFinite(price)) {
    return <p className="text-sm text-muted">{t('price.empty')}</p>;
  }
  const off = Number.isFinite(mrp) ? discountPercent(price, mrp) : 0;
  const rate = gstRateFor(price);
  const gst = Math.round(price - price / (1 + rate));
  return (
    <div className="space-y-1.5 bg-cream/60 px-4 py-3 text-sm">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-muted">{t('price.shoppersSee')}</span>
        <span className="font-semibold text-ink">{formatPrice(price)}</span>
        {off > 0 && (
          <>
            <s className="text-muted">{formatPrice(mrp)}</s>
            <span className="font-medium text-rose">
              {t('common:percentOff', { percent: off })}
            </span>
          </>
        )}
      </p>
      <p className="text-xs text-muted">
        {t('price.gst', { rate: Math.round(rate * 100), amount: formatPrice(gst) })}
      </p>
    </div>
  );
}

function ColourPicker() {
  const { t } = useTranslation();
  const { control, setValue } = useFormContext();
  const colors = useWatch({ control, name: 'colors' });
  const toggle = (name) =>
    setValue(
      'colors',
      colors.includes(name) ? colors.filter((c) => c !== name) : [...colors, name],
      { shouldDirty: true },
    );
  return (
    <ul className="flex flex-wrap gap-2">
      {Object.entries(COLORS).map(([name, hex]) => {
        const on = colors.includes(name);
        return (
          <li key={name}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => toggle(name)}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-sm transition-colors',
                on
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-white text-ink hover:border-muted',
              )}
            >
              <span
                className="size-5 rounded-full ring-1 ring-black/10"
                style={{ backgroundColor: hex }}
              />
              {t(`colours.${name}`, { defaultValue: name })}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ProductForm({ product }) {
  const { t } = useTranslation('products');
  const navigate = useNavigate();
  const save = useSaveProduct();
  const isNew = !product.id;
  const { data: categories } = useCategories();

  const form = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      ...emptyProduct,
      ...Object.fromEntries(
        Object.keys(emptyProduct).map((key) => [key, product[key] ?? emptyProduct[key]]),
      ),
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });
  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    reset,
    formState: { errors, isDirty, isSubmitted, dirtyFields },
  } = form;
  const values = useWatch({ control });
  const watched = { ...emptyProduct, ...values };

  // A new product's web address follows its name until someone edits it.
  useEffect(() => {
    if (isNew && !dirtyFields.slug) setValue('slug', slugify(watched.name ?? ''));
  }, [isNew, watched.name, dirtyFields.slug, setValue]);

  // Choosing a category on a new product fills in its usual sizes.
  useEffect(() => {
    if (!isNew || !watched.category || getValues('sizes').length > 0) return;
    const set = SIZE_SETS[findCategory(watched.category)?.sizeSet];
    if (!set) return;
    setValue(
      'sizes',
      set.sizes.map((size) => ({ size, stock: 0 })),
      { shouldDirty: true },
    );
  }, [isNew, watched.category, getValues, setValue]);

  const saving = save.isPending;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && !saving && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const onSubmit = (data) =>
    save.mutate(
      { id: product.id ?? null, data },
      {
        onSuccess: ({ product: saved, restocked }) => {
          reset({ ...data, slug: saved.slug });
          const live = saved.status === 'active';
          toast.success(
            t(
              isNew
                ? live
                  ? 'saved.addedLive'
                  : 'saved.draft'
                : live
                  ? 'saved.live'
                  : 'saved.plain',
            ),
          );
          if (restocked.length > 0) {
            const people = restocked.reduce((sum, a) => sum + a.waiting, 0);
            toast.info(
              t('saved.restocked', {
                count: people,
                sizes: restocked.map((a) => a.size).join(', '),
              }),
              { duration: 8000 },
            );
          }
          if (isNew) navigate(`/products/${saved.id}`, { replace: true });
        },
        onError: (error) => {
          if (error.field) setError(error.field, apiFieldError(error), { shouldFocus: true });
          else toast.error(error.message);
        },
      },
    );

  const onInvalid = () => toast.error(t('common:form.fixRed'), { id: 'product-invalid' });

  const setImages = (next) =>
    setValue('images', typeof next === 'function' ? next(getValues('images')) : next, {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    });

  const storeHost = env.storefrontUrl.replace(/^https?:\/\//, '');
  const waiting = product.waiting ?? [];

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
          >
            <ArrowLeft className="size-4" /> {t('editor.back')}
          </Link>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-serif text-3xl font-light text-ink sm:text-4xl">
                {isNew ? t('editor.addTitle') : product.name}
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                {isNew
                  ? t('editor.addHelp')
                  : [
                      t('editor.lastSaved', { when: timeAgo(product.updatedAt) }),
                      product.orderCount
                        ? t('editor.inOrders', { count: product.orderCount })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
              </p>
            </div>
            {!isNew && (
              <div className="flex items-center gap-2">
                <ProductStatusBadge status={product.status} />
                {product.status === 'active' && (
                  <Button
                    as="a"
                    href={storefrontLink(product.slug)}
                    target="_blank"
                    rel="noreferrer"
                    variant="outline"
                    size="sm"
                  >
                    <ExternalLink className="size-4" /> {t('editor.seeLive')}
                  </Button>
                )}
                <ProductActions product={product} afterDelete={() => navigate('/products')} />
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <FormSection
              id="photos"
              title={t('editor.photos.title')}
              where={t('editor.photos.where')}
            >
              <PhotoManager
                value={watched.images}
                onChange={setImages}
                error={fieldError(errors.images)}
              />
              <p className="mt-4 text-xs leading-relaxed text-muted">
                {t('editor.photos.tips', { max: PHOTO_RULES.max, size: PHOTO_RULES.bestSize })}
              </p>
            </FormSection>

            <FormSection
              id="details"
              title={t('editor.details.title')}
              where={t('editor.details.where')}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label={t('editor.details.name')}
                  placeholder={t('editor.details.namePlaceholder')}
                  hint={t('common:form.inEnglish')}
                  error={fieldError(errors.name)}
                  className="sm:col-span-2"
                  {...register('name')}
                />
                <Select
                  label={t('editor.details.category')}
                  error={fieldError(errors.category)}
                  hint={t('editor.details.categoryHint')}
                  {...register('category')}
                >
                  <option value="">{t('common:form.choose')}</option>
                  {GROUPS.map((group) => (
                    <optgroup key={group} label={t(`common:categoryGroups.${group}`)}>
                      {(categories ?? [])
                        .filter((c) => c.group === group)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                            {c.visible ? '' : ` (${t('editor.details.hiddenCategory')})`}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </Select>
                <Textarea
                  label={t('editor.details.description')}
                  placeholder={t('editor.details.descriptionPlaceholder')}
                  maxLength={2000}
                  count={watched.description?.length}
                  error={fieldError(errors.description)}
                  rows={5}
                  className="sm:col-span-2"
                  {...register('description')}
                />
              </div>
            </FormSection>

            <FormSection id="price" title={t('editor.price.title')} where={t('editor.price.where')}>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label={t('editor.price.price')}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder={t('editor.price.pricePlaceholder')}
                  hint={t('editor.price.priceHint')}
                  error={fieldError(errors.price)}
                  {...register('price', { valueAsNumber: true })}
                />
                <Input
                  label={t('editor.price.mrp')}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder={t('editor.price.mrpPlaceholder')}
                  hint={t('editor.price.mrpHint')}
                  error={fieldError(errors.mrp)}
                  {...register('mrp', { valueAsNumber: true })}
                />
              </div>
              <div className="mt-5">
                <PriceSummary price={watched.price} mrp={watched.mrp} />
              </div>
              <div className="mt-5">
                <PriceHelper price={watched.price} />
              </div>
            </FormSection>

            <FormSection id="sizes" title={t('editor.sizes.title')} where={t('editor.sizes.where')}>
              <SizesStock waiting={waiting} />
            </FormSection>

            <FormSection
              id="colours"
              title={t('editor.colours.title')}
              where={t('editor.colours.where')}
            >
              <ColourPicker />
            </FormSection>

            <FormSection id="specs" title={t('editor.specs.title')} where={t('editor.specs.where')}>
              <SpecsEditor />
            </FormSection>

            <FormSection
              id="address"
              title={t('editor.address.title')}
              where={t('editor.address.where')}
            >
              <Input
                label={t('editor.address.link')}
                error={fieldError(errors.slug)}
                hint={isNew ? t('editor.address.hintNew') : t('editor.address.hintEdit')}
                inputClassName="font-mono text-sm"
                {...register('slug', { setValueAs: (v) => slugify(v) })}
              />
              <p className="mt-2 text-xs break-all text-muted">
                {`${storeHost}/products/`}
                <span className="text-ink">{watched.slug || t('editor.address.example')}</span>
              </p>
            </FormSection>
          </div>

          {/* Right column: visibility and live preview */}
          <aside className="space-y-6 lg:sticky lg:top-22 lg:max-h-[calc(100dvh-11rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain">
            <section className="border border-line bg-white p-5 shadow-card">
              <h2 className="text-base font-medium text-ink">{t('editor.side.title')}</h2>
              <fieldset className="mt-4 space-y-2">
                <legend className="sr-only">{t('editor.side.who')}</legend>
                {PRODUCT_STATUSES.map((id) => {
                  const Icon = STATUS_ICONS[id];
                  const on = watched.status === id;
                  return (
                    <label
                      key={id}
                      className={cn(
                        'flex cursor-pointer gap-3 border px-3.5 py-3 transition-colors',
                        on ? 'border-gold bg-gold-light/25' : 'border-line hover:border-muted/50',
                      )}
                    >
                      <input type="radio" value={id} className="sr-only" {...register('status')} />
                      <Icon
                        className={cn(
                          'mt-0.5 size-4.5 shrink-0',
                          on ? 'text-gold-dark' : 'text-muted',
                        )}
                      />
                      <span>
                        <span className="block text-sm font-medium text-ink">
                          {t(`common:productStatus.${id}.label`)}
                        </span>
                        <span className="block text-xs text-muted">
                          {t(`common:productStatus.${id}.help`)}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              <div className="mt-5 space-y-4 border-t border-line pt-5">
                <Select label={t('editor.side.badge')} {...register('badge')}>
                  {BADGES.map((b) => (
                    <option key={b} value={b}>
                      {t(`badges.${b || 'none'}`)}
                    </option>
                  ))}
                </Select>
                <Checkbox label={t('editor.side.bestseller')} {...register('bestseller')} />
              </div>
            </section>

            <section className="border border-line bg-white p-5 shadow-card">
              <h2 className="text-base font-medium text-ink">{t('editor.side.preview')}</h2>
              <p className="mt-0.5 mb-4 text-xs text-muted">{t('editor.side.previewHelp')}</p>
              <ProductCardPreview product={watched} />
              <h3 className="mt-6 mb-3 text-xs font-medium tracking-[0.12em] text-muted uppercase">
                {t('editor.side.where')}
              </h3>
              <WhereItShows product={watched} createdAt={product.createdAt} />
            </section>
          </aside>
        </div>

        {/* Save bar */}
        <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-white/95 backdrop-blur sm:-mx-6 lg:-mx-10">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <p className="hidden text-sm text-muted sm:block" aria-live="polite">
              {isDirty ? (
                <span className="inline-flex items-center gap-2 text-ink">
                  <span className="size-2 rounded-full bg-gold" /> {t('common:saveBar.unsaved')}
                </span>
              ) : isNew ? (
                t('common:saveBar.nothingYet')
              ) : (
                t('common:saveBar.allSaved')
              )}
            </p>
            <div className="flex flex-1 justify-end gap-2 sm:flex-none">
              {isDirty && !isNew && (
                <Button variant="ghost" onClick={() => reset()} disabled={saving}>
                  {t('common:saveBar.undo')}
                </Button>
              )}
              <Button
                type="submit"
                variant="gold"
                loading={saving}
                disabled={!isNew && !isDirty}
                className="flex-1 sm:flex-none"
              >
                {isNew
                  ? watched.status === 'active'
                    ? t('editor.bar.addLive')
                    : t('editor.bar.saveDraft')
                  : t('common:actions.saveChanges')}
              </Button>
            </div>
          </div>
        </div>
      </form>

      <Modal
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title={t('common:saveBar.leaveTitle')}
        description={t('editor.leaveHelp')}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => blocker.reset?.()}>
            {t('common:saveBar.stay')}
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={() => blocker.proceed?.()}>
            {t('common:saveBar.leave')}
          </Button>
        </div>
      </Modal>
    </FormProvider>
  );
}

export default function ProductEditorPage() {
  const { t } = useTranslation('products');
  const { id } = useParams();
  const { data, isPending, isError, error } = useProduct(id);

  if (!id) return <ProductForm product={{}} />;
  if (isPending) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }
  if (isError) {
    return (
      <EmptyState
        icon={<PackageX />}
        title={t('editor.notFound')}
        description={error.status === 404 ? error.message : t('common:loadFailed')}
        action={
          <Button as={Link} to="/products" variant="outline">
            {t('editor.backToList')}
          </Button>
        }
      />
    );
  }
  return <ProductForm key={`${data.id}-${data.updatedAt}`} product={data} />;
}
