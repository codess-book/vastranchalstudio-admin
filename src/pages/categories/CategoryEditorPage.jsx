import { ArrowLeft, ExternalLink, Lock, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import { apiFieldError, fieldError } from '@/i18n';

/** Form errors are kept as codes so they follow the admin language. */
const shown = (code) => fieldError(code ? { message: code } : null);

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
  const { t } = useTranslation('categories');
  const navigate = useNavigate();
  const remove = useDeleteCategory();
  const [open, setOpen] = useState(false);
  const used = category.products.all;

  return (
    <Card title={t('delete.title')}>
      {used > 0 ? (
        <p className="text-sm text-muted">{t('delete.inUse', { count: used })}</p>
      ) : (
        <>
          <p className="text-sm text-muted">{t('delete.free')}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 text-danger"
            onClick={() => setOpen(true)}
          >
            <Trash2 className="size-4" /> {t('delete.button', { name: category.label })}
          </Button>
        </>
      )}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={t('delete.confirmTitle', { name: category.label })}
        description={t('delete.confirmHelp')}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t('delete.keep')}
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(category.id, {
                onSuccess: () => {
                  toast.success(t('delete.done', { name: category.label }));
                  navigate('/categories', { replace: true, state: { leave: true } });
                },
                onError: (e) => toast.error(e.message),
              })
            }
          >
            {t('common:actions.delete')}
          </Button>
        </div>
      </Modal>
    </Card>
  );
}

function CategoryForm({ category }) {
  const { t } = useTranslation('categories');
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
    if (!form.label.trim()) nextErrors.label = 'CATEGORY_NAME_REQUIRED';
    if (form.onHome && !form.cover) nextErrors.cover = 'CATEGORY_COVER_REQUIRED';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      toast.error(t('common:form.fixRed'));
      return;
    }
    save.mutate(
      { ...form, id: isNew ? slug : category.id, isNew },
      {
        onSuccess: ({ id }) => {
          toast.success(isNew ? t('added', { name: form.label }) : t('common:saveBar.saved'));
          setSaved(form);
          if (isNew) navigate(`/categories/${id}`, { replace: true });
        },
        onError: (err) => {
          if (err.field) setErrors({ [err.field]: apiFieldError(err).message });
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
        <ArrowLeft className="size-4" /> {t('title')}
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-3xl text-ink sm:text-4xl">
          {isNew ? t('editor.addTitle') : category.label}
        </h1>
        {!isNew && category.visible && (
          <a
            href={storeLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-gold-dark hover:underline"
          >
            {t('editor.seeLive')} <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Card title={t('editor.basics')}>
              <div className="space-y-5">
                <Input
                  label={t('editor.name')}
                  value={form.label}
                  onChange={(e) => set('label', e.target.value)}
                  error={shown(errors.label)}
                  maxLength={40}
                  placeholder={t('editor.namePlaceholder')}
                  hint={t('editor.nameHint')}
                />
                <Select
                  label={t('editor.menu')}
                  value={form.group}
                  onChange={(e) => set('group', e.target.value)}
                  error={shown(errors.group)}
                  hint={t('editor.menuHint')}
                >
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {t(`common:categoryGroups.${g}`)}
                    </option>
                  ))}
                </Select>
                {isNew ? (
                  <Input
                    label={t('editor.address')}
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set('id', slugify(e.target.value));
                    }}
                    error={shown(errors.id)}
                    hint={t('editor.addressHint', {
                      link: `${env.storefrontUrl.replace(/^https?:\/\//, '')}/collections/${slug || '…'}`,
                    })}
                  />
                ) : (
                  <div>
                    <p className="text-sm font-medium text-ink">{t('editor.address')}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                      <Lock className="size-3.5" /> {`/collections/${category.id}`}
                    </p>
                    <p className="mt-1 text-xs text-muted">{t('editor.addressFixed')}</p>
                  </div>
                )}
                <Textarea
                  label={t('editor.description')}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  rows={2}
                  maxLength={160}
                  placeholder={t('editor.descriptionPlaceholder')}
                  hint={t('editor.descriptionHint')}
                />
              </div>
            </Card>

            <Card title={t('editor.cover')}>
              <ImageField
                purpose="categories"
                label={t('editor.coverLabel')}
                value={form.cover}
                onChange={(v) => set('cover', v)}
                error={shown(errors.cover)}
                where={t('editor.coverWhere')}
                size={t('editor.coverSize')}
                rules={COVER_RULES}
                preview={(image) => <ArchPreview image={image} label={form.label} />}
              />
            </Card>

            <Card title={t('editor.sizes')} description={t('editor.sizesHelp')}>
              <div className="space-y-6">
                <Select
                  label={t('editor.usualSizes')}
                  value={form.sizeSet}
                  onChange={(e) => set('sizeSet', e.target.value)}
                  error={shown(errors.sizeSet)}
                  className="sm:max-w-xs"
                >
                  {Object.keys(SIZE_SETS).map((id) => (
                    <option key={id} value={id}>
                      {t(`common:sizeSets.${id}`)}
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
            <Card title={t('editor.side.title')}>
              <div className="space-y-4">
                <div>
                  <Checkbox
                    label={t('editor.side.visible')}
                    checked={form.visible}
                    onChange={(e) => {
                      set('visible', e.target.checked);
                      if (!e.target.checked) set('onHome', false);
                    }}
                  />
                  <p className="mt-1 pl-6.5 text-xs text-muted">
                    {form.visible
                      ? t('editor.side.visibleOn')
                      : category.products.live
                        ? t('editor.side.visibleOffLive', { count: category.products.live })
                        : t('editor.side.visibleOff')}
                  </p>
                </div>
                <div>
                  <Checkbox
                    label={t('editor.side.onHome')}
                    checked={form.onHome}
                    disabled={!form.visible || (homeFull && !form.onHome)}
                    onChange={(e) => set('onHome', e.target.checked)}
                  />
                  <p className="mt-1 pl-6.5 text-xs text-muted">
                    {homeFull && !form.onHome
                      ? t('editor.side.homeFull', { max: HOME_LIMIT })
                      : t('editor.side.homeUsed', {
                          used: homeUsed + (form.onHome ? 1 : 0),
                          max: HOME_LIMIT,
                        })}
                  </p>
                  {errors.onHome && (
                    <p className="mt-1 text-xs text-danger">{shown(errors.onHome)}</p>
                  )}
                </div>
              </div>
            </Card>
            {form.visible && form.onHome && (
              <Card title={t('editor.side.preview')} description={t('editor.side.previewHelp')}>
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
                <Button variant="ghost" onClick={() => setForm(saved)} disabled={save.isPending}>
                  {t('common:saveBar.undo')}
                </Button>
              )}
              <Button
                type="submit"
                variant="gold"
                loading={save.isPending}
                disabled={!isNew && !isDirty}
                className="flex-1 sm:flex-none"
              >
                {isNew ? t('add') : t('common:actions.saveChanges')}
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
    </>
  );
}

export default function CategoryEditorPage() {
  const { t } = useTranslation('categories');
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
          title={error.status === 404 ? t('editor.notFound') : t('editor.loadFailed')}
          description={error.message}
          action={
            <Button as={Link} to="/categories" variant="outline">
              {t('editor.backToList')}
            </Button>
          }
        />
      </div>
    );
  }
  return <CategoryForm key={data.id} category={data} />;
}
