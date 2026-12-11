import { ArrowLeft, ExternalLink, Lock, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ArchPreview } from '@/components/categories/ArchPreview';
import { SizeChartEditor } from '@/components/categories/SizeChartEditor';
import { ImageField } from '@/components/media/ImageField';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { SIZE_SETS } from '@/config/catalog';
import { env } from '@/config/env';
import {
  GROUPS,
  HOME_LIMIT,
  useCategories,
  useCategory,
  useDeleteCategory,
  useSaveCategory,
} from '@/features/categories/categoriesApi';
import { slugify } from '@/features/products/productsApi';

const BLANK = {
  id: '',
  label: '',
  group: 'Ethnic',
  sizeSet: 'apparel',
  description: '',
  cover: null,
  visible: true,
  onHome: false,
  sizeChart: { note: '', tables: [] },
  products: { all: 0, live: 0 },
};

const COVER_RULES = { ratio: 3 / 4.3, minWidth: 900 };

function DeleteCategory({ category }) {
  const navigate = useNavigate();
  const remove = useDeleteCategory();
  const [open, setOpen] = useState(false);
  const used = category.products.all;

  return (
    <Card title="Delete category">
      {used > 0 ? (
        <p className="text-sm text-muted">
          {used} {used === 1 ? 'product is' : 'products are'} in this category, so it can’t be
          deleted. Move them to another category first, or untick “Show on the website” above to
          hide it.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">
            No products use it. Deleting removes it from the menu and the home page.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 text-danger"
            onClick={() => setOpen(true)}
          >
            <Trash2 className="size-4" /> Delete {category.label}
          </Button>
        </>
      )}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={`Delete ${category.label}?`}
        description="It disappears from your website straight away. This can’t be undone."
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Keep it
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(category.id, {
                onSuccess: () => {
                  toast.success(`${category.label} deleted`);
                  navigate('/categories', { replace: true, state: { leave: true } });
                },
                onError: (e) => toast.error(e.message),
              })
            }
          >
            Delete
          </Button>
        </div>
      </Modal>
    </Card>
  );
}

function CategoryForm({ category }) {
  const navigate = useNavigate();
  const save = useSaveCategory();
  const { data: all } = useCategories();
  const isNew = !category.id;
  const [saved, setSaved] = useState(category);
  const [form, setForm] = useState(category);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState({});
  const isDirty = JSON.stringify(form) !== JSON.stringify(saved);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const slug = isNew ? (slugTouched ? form.id : slugify(form.label)) : category.id;
  const homeUsed = (all ?? []).filter((c) => c.onHome && c.id !== category.id).length;
  const homeFull = homeUsed >= HOME_LIMIT;

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && !save.isPending && currentLocation.pathname !== nextLocation.pathname,
  );

  const submit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.label.trim()) nextErrors.label = 'Give the category a name.';
    if (form.onHome && !form.cover)
      nextErrors.cover = 'Add a cover photo to show it on the home page.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      toast.error('Please fix the highlighted fields.');
      return;
    }
    save.mutate(
      { ...form, id: isNew ? slug : category.id, isNew },
      {
        onSuccess: ({ id }) => {
          toast.success(isNew ? `${form.label} added` : 'Changes saved');
          setSaved(form);
          if (isNew) navigate(`/categories/${id}`, { replace: true });
        },
        onError: (err) => {
          if (err.field) setErrors({ [err.field]: err.message });
          toast.error(err.message);
        },
      },
    );
  };

  const storeLink = `${env.storefrontUrl}/collections/${slug}`;

  return (
    <>
      <Link
        to="/categories"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> Categories
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-3xl text-ink sm:text-4xl">
          {isNew ? 'Add a category' : category.label}
        </h1>
        {!isNew && category.visible && (
          <a
            href={storeLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-gold-dark hover:underline"
          >
            See it on the website <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Card title="Basics">
              <div className="space-y-5">
                <Input
                  label="Name"
                  value={form.label}
                  onChange={(e) => set('label', e.target.value)}
                  error={errors.label}
                  maxLength={40}
                  placeholder="e.g. Sarees"
                  hint="Shown in the menu, on the home page and as the title of its page."
                />
                <Select
                  label="Menu"
                  value={form.group}
                  onChange={(e) => set('group', e.target.value)}
                  hint="Which menu it sits under on the website."
                >
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g} wear
                    </option>
                  ))}
                </Select>
                {isNew ? (
                  <Input
                    label="Web address"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set('id', slugify(e.target.value));
                    }}
                    error={errors.id}
                    hint={`Its page will be ${env.storefrontUrl.replace(/^https?:\/\//, '')}/collections/${slug || '…'}. This can’t be changed later.`}
                  />
                ) : (
                  <div>
                    <p className="text-sm font-medium text-ink">Web address</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                      <Lock className="size-3.5" /> /collections/{category.id}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Fixed, so links people have shared keep working.
                    </p>
                  </div>
                )}
                <Textarea
                  label="Short description (optional)"
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  rows={2}
                  maxLength={160}
                  placeholder="e.g. Silk, georgette and chiffon drapes for every occasion."
                  hint="One line under the title on its page. Also shown on Google."
                />
              </div>
            </Card>

            <Card title="Cover photo">
              <ImageField
                label="Category photo"
                value={form.cover}
                onChange={(v) => set('cover', v)}
                error={errors.cover}
                where="In the arch on the home page (“Shop by category”), and at the top of this category’s page."
                size="1200 × 1700 portrait. Keep the face and outfit in the middle: the top is rounded."
                rules={COVER_RULES}
                preview={(image) => <ArchPreview image={image} label={form.label} />}
              />
            </Card>

            <Card
              title="Sizes"
              description="New products in this category start with these sizes. The size chart opens from every product page."
            >
              <div className="space-y-6">
                <Select
                  label="Usual sizes"
                  value={form.sizeSet}
                  onChange={(e) => set('sizeSet', e.target.value)}
                  className="sm:max-w-xs"
                >
                  {Object.entries(SIZE_SETS).map(([id, s]) => (
                    <option key={id} value={id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
                <SizeChartEditor
                  value={form.sizeChart}
                  onChange={(v) => set('sizeChart', v)}
                  defaultSizes={SIZE_SETS[form.sizeSet].sizes}
                />
              </div>
            </Card>

            {!isNew && <DeleteCategory category={category} />}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <Card title="On the website">
              <div className="space-y-4">
                <div>
                  <Checkbox
                    label="Show on the website"
                    checked={form.visible}
                    onChange={(e) => {
                      set('visible', e.target.checked);
                      if (!e.target.checked) set('onHome', false);
                    }}
                  />
                  <p className="mt-1 pl-6.5 text-xs text-muted">
                    {form.visible
                      ? 'In the menu, with its own page.'
                      : `Hidden from the menu and home page.${category.products.live ? ` Its ${category.products.live} live products can still be found by search.` : ''}`}
                  </p>
                </div>
                <div>
                  <Checkbox
                    label="Show in “Shop by category” on the home page"
                    checked={form.onHome}
                    disabled={!form.visible || (homeFull && !form.onHome)}
                    onChange={(e) => set('onHome', e.target.checked)}
                  />
                  <p className="mt-1 pl-6.5 text-xs text-muted">
                    {homeFull && !form.onHome
                      ? `All ${HOME_LIMIT} spots are used. Take another category off first.`
                      : `${homeUsed + (form.onHome ? 1 : 0)} of ${HOME_LIMIT} spots used.`}
                  </p>
                  {errors.onHome && <p className="mt-1 text-xs text-danger">{errors.onHome}</p>}
                </div>
              </div>
            </Card>
            {form.visible && form.onHome && (
              <Card title="Preview" description="How it looks on the home page.">
                <ArchPreview image={form.cover} label={form.label} className="mx-auto" />
              </Card>
            )}
          </aside>
        </div>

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
                <Button variant="ghost" onClick={() => setForm(saved)} disabled={save.isPending}>
                  Undo changes
                </Button>
              )}
              <Button
                type="submit"
                variant="gold"
                loading={save.isPending}
                disabled={!isNew && !isDirty}
                className="flex-1 sm:flex-none"
              >
                {isNew ? 'Add category' : 'Save changes'}
              </Button>
            </div>
          </div>
        </div>
      </form>

      <Modal
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Leave without saving?"
        description="Your changes to this category will be lost."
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
    </>
  );
}

export default function CategoryEditorPage() {
  const { id } = useParams();
  const isNew = !id;
  const { data, isPending, error } = useCategory(id);

  if (isNew) return <CategoryForm category={BLANK} />;
  if (isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title={error.status === 404 ? 'Category not found' : 'Couldn’t load this category'}
          description={error.message}
          action={
            <Button as={Link} to="/categories" variant="outline">
              Back to categories
            </Button>
          }
        />
      </div>
    );
  }
  return <CategoryForm key={data.id} category={data} />;
}
