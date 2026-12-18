import { useTranslation } from 'react-i18next';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ProductTagPicker } from '@/components/content/ProductTagPicker';
import { ReelPreview } from '@/components/content/ReelPreview';
import { ImageField } from '@/components/media/ImageField';
import { VideoField } from '@/components/media/VideoField';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useProductOptions } from '@/features/products/productsApi';
import { MAX_TAGS, useDeleteReel, useReels, useSaveReel } from '@/features/reels/reelsApi';

const BLANK = {
  video: null,
  poster: null,
  caption: '',
  instagramUrl: '',
  productIds: [],
  visible: true,
};

const formOf = ({ video, poster, caption, instagramUrl, productIds, visible }) => ({
  video,
  poster,
  caption,
  instagramUrl,
  productIds,
  visible,
});

function ReelForm({ reel, number }) {
  const { t } = useTranslation('reels');
  const navigate = useNavigate();
  const save = useSaveReel();
  const remove = useDeleteReel();
  const options = useProductOptions();
  const isNew = !reel.id;
  const [base, setBase] = useState(() => formOf(reel));
  const [form, setForm] = useState(base);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);

  // Tagged products that aren't live (drafts, hidden or deleted) aren't in the options.
  const known = Object.fromEntries((reel.products ?? []).map((p) => [p.id, p]));
  const byId = new Map((options.data ?? []).map((p) => [p.id, p]));
  const shown = form.productIds.map((id) => byId.get(id)).filter(Boolean);

  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(patch).map((k) => [k, null])) }));
  };

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { ...form, id: reel.id ?? null },
      {
        onSuccess: ({ id }) => {
          setBase(form);
          toast.success(isNew ? t('reels:reelAdded') : t('reels:reelSaved'));
          if (isNew) navigate(`/reels/${id}`, { replace: true });
        },
        onError: (err) => {
          if (err.field) setErrors({ [err.field]: err.message });
          toast.error(err.message);
        },
      },
    );
  };

  return (
    <>
      <Link
        to="/reels"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('reels:reels')}
      </Link>
      <h1 className="mb-6 font-serif text-3xl text-ink sm:text-4xl">
        {isNew ? t('reels:addAReel') : t('reels:reelNumber', { n: number })}
      </h1>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Card title={t('reels:video')}>
              <div className="space-y-8">
                <VideoField
                  label={t('reels:video')}
                  value={{ video: form.video, poster: form.poster }}
                  onChange={set}
                  error={errors.video}
                  where={t('reels:playsSilentlyInTheWatch')}
                  size={t('common:uploadSizes.reelVideo')}
                />
                {form.video && (
                  <ImageField
                    purpose="reels"
                    label={t('reels:coverPhoto')}
                    value={form.poster}
                    onChange={(poster) => set({ poster })}
                    where={t('reels:shownWhileTheVideoLoads')}
                    size={t('common:uploadSizes.portrait1920')}
                    rules={{ ratio: 9 / 16, minWidth: 720 }}
                  />
                )}
              </div>
            </Card>

            <Card title={t('reels:words')}>
              <div className="space-y-5">
                <Input
                  label={t('reels:lineOnTheVideo')}
                  value={form.caption}
                  onChange={(e) => set({ caption: e.target.value })}
                  maxLength={80}
                  error={errors.caption}
                  placeholder={t('reels:eGTempleBorderSilk')}
                  hint={t('reels:shortAndSimpleLongLines')}
                />
                <Input
                  label={t('reels:instagramLinkOptional')}
                  type="url"
                  value={form.instagramUrl}
                  onChange={(e) => set({ instagramUrl: e.target.value })}
                  error={errors.instagramUrl}
                  placeholder="https://www.instagram.com/reel/…"
                  hint={t('reels:addsAViewOnInstagram')}
                />
              </div>
            </Card>

            <Card
              title={t('reels:productsInVideo', { count: form.productIds.length, max: MAX_TAGS })}
              description={t('reels:shoppersBuyTheseStraightFrom')}
            >
              <ProductTagPicker
                value={form.productIds}
                onChange={(productIds) => set({ productIds })}
                options={options.data}
                loading={options.isPending}
                known={known}
                max={MAX_TAGS}
                error={errors.productIds}
              />
            </Card>

            <Card title={t('reels:showOnTheWebsite')}>
              <Checkbox
                label={t('reels:showThisReelOnThe')}
                checked={form.visible}
                onChange={(e) => set({ visible: e.target.checked })}
              />
              <p className="mt-2 text-xs text-muted">{t('reels:turnItOffToHide')}</p>
            </Card>

            {!isNew && (
              <Card title={t('reels:deleteReel')}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-danger"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 className="size-4" /> {t('reels:deleteThisReel')}
                </Button>
              </Card>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card title={t('reels:preview')} description={t('reels:howTheCardLooksOn')}>
              <ReelPreview reel={form} products={shown} play className="mx-auto w-full max-w-64" />
            </Card>
          </aside>
        </div>
        <SaveBar
          dirty={dirty}
          isNew={isNew}
          saving={save.isPending}
          onUndo={() => {
            setForm(base);
            setErrors({});
          }}
          label={isNew ? t('reels:addReel') : t('reels:saveChanges')}
        />
      </form>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title={t('reels:deleteThisReel2')}
        description={t('reels:itDisappearsFromTheHome')}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            {t('reels:keepIt')}
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(reel.id, {
                onSuccess: () => {
                  toast.success(t('reels:reelDeleted'));
                  setBase(form);
                  navigate('/reels', { replace: true, state: { leave: true } });
                },
                onError: (e) => {
                  setConfirm(false);
                  toast.error(e.message);
                },
              })
            }
          >
            {t('reels:delete')}
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function ReelEditorPage() {
  const { t } = useTranslation('reels');
  const { id } = useParams();
  const { data, isPending } = useReels();
  if (!id) return <ReelForm reel={BLANK} />;
  if (isPending) return <Skeleton className="h-96" />;
  const index = data.findIndex((r) => r.id === id);
  if (index < 0) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title={t('reels:reelNotFound')}
          description={t('reels:itMayHaveBeenDeleted')}
          action={
            <Button as={Link} to="/reels" variant="outline">
              {t('reels:backToReels')}
            </Button>
          }
        />
      </div>
    );
  }
  return <ReelForm key={id} reel={data[index]} number={index + 1} />;
}
