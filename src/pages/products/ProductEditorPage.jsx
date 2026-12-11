import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ExternalLink, Eye, EyeOff, MapPin, PackageX, PencilLine } from 'lucide-react';
import { useEffect } from 'react';
import { FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { PhotoManager } from '@/components/products/PhotoManager';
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
import { useCategories } from '@/features/categories/categoriesApi';
import { emptyProduct, productSchema } from '@/features/products/productSchema';
import {
  PRODUCT_STATUS,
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
  if (!Number.isFinite(price)) {
    return <p className="text-sm text-muted">Enter a price to see how shoppers will see it.</p>;
  }
  const off = Number.isFinite(mrp) ? discountPercent(price, mrp) : 0;
  const rate = gstRateFor(price);
  const gst = Math.round(price - price / (1 + rate));
  return (
    <div className="space-y-1.5 bg-cream/60 px-4 py-3 text-sm">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-muted">Shoppers see:</span>
        <span className="font-semibold text-ink">{formatPrice(price)}</span>
        {off > 0 && (
          <>
            <s className="text-muted">{formatPrice(mrp)}</s>
            <span className="font-medium text-rose">{off}% off</span>
          </>
        )}
      </p>
      <p className="text-xs text-muted">
        Includes {Math.round(rate * 100)}% GST ({formatPrice(gst)}). GST is 5% up to ₹2,500 a piece
        and 18% above.
      </p>
    </div>
  );
}

function ColourPicker() {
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
              {name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ProductForm({ product }) {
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
            isNew
              ? live
                ? 'Product added and live on the website'
                : 'Product saved as a draft'
              : live
                ? 'Saved. The website shows the changes now.'
                : 'Saved',
          );
          if (restocked.length > 0) {
            const people = restocked.reduce((sum, a) => sum + a.waiting, 0);
            toast.info(
              `${people} ${people === 1 ? 'shopper' : 'shoppers'} asked to be told when ${restocked
                .map((a) => a.size)
                .join(', ')} is back. You can message them from Stock alerts.`,
              { duration: 8000 },
            );
          }
          if (isNew) navigate(`/products/${saved.id}`, { replace: true });
        },
        onError: (error) => {
          if (error.field) setError(error.field, { message: error.message }, { shouldFocus: true });
          else toast.error(error.message || 'Couldn’t save. Please try again.');
        },
      },
    );

  const onInvalid = () =>
    toast.error('A few things need fixing. They’re marked in red.', { id: 'product-invalid' });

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
            <ArrowLeft className="size-4" /> All products
          </Link>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-serif text-3xl font-light text-ink sm:text-4xl">
                {isNew ? 'Add a product' : product.name}
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                {isNew
                  ? 'Fill in the parts below. Save it as a draft any time; make it live when it’s ready.'
                  : `Last saved ${timeAgo(product.updatedAt)}${product.orderCount ? ` · in ${product.orderCount} ${product.orderCount === 1 ? 'order' : 'orders'}` : ''}`}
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
                    <ExternalLink className="size-4" /> See it live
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
              title="Photos"
              where="1st photo: the shop grid and the home page. 2nd photo: shows when shoppers point at the product. All photos: the gallery on the product page."
            >
              <PhotoManager
                value={watched.images}
                onChange={setImages}
                error={errors.images?.message}
              />
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Up to {PHOTO_RULES.max} photos. Best: standing (portrait) photos,{' '}
                {PHOTO_RULES.bestSize}, the same plain background for every product. Start with the
                full outfit from the front, then the back, a close-up of the fabric or work, and the
                dupatta or blouse. Drag photos, or use the arrows, to change the order.
              </p>
            </FormSection>

            <FormSection
              id="details"
              title="Name and description"
              where="The name shows under the photo everywhere. The description shows on the product page."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Product name"
                  placeholder="e.g. Plum Kanjivaram Silk Saree"
                  error={errors.name?.message}
                  className="sm:col-span-2"
                  {...register('name')}
                />
                <Select
                  label="Category"
                  error={errors.category?.message}
                  hint="Decides which shop page and menu it’s in."
                  {...register('category')}
                >
                  <option value="">Choose…</option>
                  {['Ethnic', 'Western'].map((group) => (
                    <optgroup key={group} label={`${group} wear`}>
                      {(categories ?? [])
                        .filter((c) => c.group === group)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                            {c.visible ? '' : ' (hidden)'}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </Select>
                <Textarea
                  label="Description"
                  placeholder="What it’s made of, how it feels, when to wear it. 2 to 4 sentences is plenty."
                  maxLength={2000}
                  count={watched.description?.length}
                  error={errors.description?.message}
                  rows={5}
                  className="sm:col-span-2"
                  {...register('description')}
                />
              </div>
            </FormSection>

            <FormSection
              id="price"
              title="Price"
              where="Under the photo in the shop grid, and on the product page. Bag and checkout use the selling price."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Selling price (₹)"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="e.g. 4299"
                  hint="What the customer pays, GST included."
                  error={errors.price?.message}
                  {...register('price', { valueAsNumber: true })}
                />
                <Input
                  label="MRP (₹)"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="e.g. 6499"
                  hint="Shown crossed out. Same as the price if there’s no discount."
                  error={errors.mrp?.message}
                  {...register('mrp', { valueAsNumber: true })}
                />
              </div>
              <div className="mt-5">
                <PriceSummary price={watched.price} mrp={watched.mrp} />
              </div>
            </FormSection>

            <FormSection
              id="sizes"
              title="Sizes and stock"
              where="The size buttons on the product page. A size with 0 pieces shows as sold out, with a “Notify me” button for shoppers."
            >
              <SizesStock waiting={waiting} />
            </FormSection>

            <FormSection
              id="colours"
              title="Colours"
              where="The colour filter on shop pages, and small dots under the photo when there’s more than one."
            >
              <ColourPicker />
            </FormSection>

            <FormSection
              id="specs"
              title="Product details"
              where="The “Product details” list on the product page, e.g. Fabric: Silk."
            >
              <SpecsEditor />
            </FormSection>

            <FormSection
              id="address"
              title="Web address"
              where="The link to this product. Filled in from the name."
            >
              <Input
                label="Link"
                error={errors.slug?.message}
                hint={
                  isNew
                    ? 'Usually fine as it is.'
                    : 'Changing it breaks links already shared on WhatsApp or Instagram. Leave it unless you must.'
                }
                inputClassName="font-mono text-sm"
                {...register('slug', { setValueAs: (v) => slugify(v) })}
              />
              <p className="mt-2 text-xs break-all text-muted">
                {storeHost}/products/
                <span className="text-ink">{watched.slug || 'product-name'}</span>
              </p>
            </FormSection>
          </div>

          {/* Right column: visibility and live preview */}
          <aside className="space-y-6 lg:sticky lg:top-22 lg:max-h-[calc(100dvh-11rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain">
            <section className="border border-line bg-white p-5 shadow-card">
              <h2 className="text-base font-medium text-ink">On the website</h2>
              <fieldset className="mt-4 space-y-2">
                <legend className="sr-only">Who can see it</legend>
                {Object.entries(PRODUCT_STATUS).map(([id, meta]) => {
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
                        <span className="block text-sm font-medium text-ink">{meta.label}</span>
                        <span className="block text-xs text-muted">{meta.help}</span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              <div className="mt-5 space-y-4 border-t border-line pt-5">
                <Select label="Label on the photo" {...register('badge')}>
                  {BADGES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </Select>
                <Checkbox label="Show in Best sellers" {...register('bestseller')} />
              </div>
            </section>

            <section className="border border-line bg-white p-5 shadow-card">
              <h2 className="text-base font-medium text-ink">Preview</h2>
              <p className="mt-0.5 mb-4 text-xs text-muted">
                How it looks in the shop. Point at it to see the 2nd photo.
              </p>
              <ProductCardPreview product={watched} />
              <h3 className="mt-6 mb-3 text-xs font-medium tracking-[0.12em] text-muted uppercase">
                Where it shows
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
                  <span className="size-2 rounded-full bg-gold" /> Unsaved changes
                </span>
              ) : isNew ? (
                'Nothing saved yet'
              ) : (
                'All changes saved'
              )}
            </p>
            <div className="flex flex-1 justify-end gap-2 sm:flex-none">
              {isDirty && !isNew && (
                <Button variant="ghost" onClick={() => reset()} disabled={saving}>
                  Undo changes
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
                    ? 'Add and make live'
                    : 'Save draft'
                  : 'Save changes'}
              </Button>
            </div>
          </div>
        </div>
      </form>

      <Modal
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Leave without saving?"
        description="Your changes to this product will be lost."
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => blocker.reset?.()}>
            Stay and save
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={() => blocker.proceed?.()}>
            Leave
          </Button>
        </div>
      </Modal>
    </FormProvider>
  );
}

export default function ProductEditorPage() {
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
        title="Product not found"
        description={error.status === 404 ? error.message : 'It didn’t load. Please try again.'}
        action={
          <Button as={Link} to="/products" variant="outline">
            Back to products
          </Button>
        }
      />
    );
  }
  return <ProductForm key={`${data.id}-${data.updatedAt}`} product={data} />;
}
