import { Trans, useTranslation } from 'react-i18next';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { SlidePreview } from '@/components/content/HomePreviews';
import { LinkPicker } from '@/components/content/LinkPicker';
import { ImageField } from '@/components/media/ImageField';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { slideState, useDeleteSlide, useHome, useSaveSlide } from '@/features/home/homeApi';

const BLANK = {
  eyebrow: '',
  lines: ['', ''],
  cta: '',
  to: '',
  image: null,
  mobileImage: null,
  visible: true,
  startsOn: null,
  endsOn: null,
};

function SlideForm({ slide, number }) {
  const { t } = useTranslation('banners');
  const navigate = useNavigate();
  const save = useSaveSlide();
  const remove = useDeleteSlide();
  const isNew = !slide.id;
  const [base, setBase] = useState(slide);
  const [form, setForm] = useState(slide);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  const state = slideState(form);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const setLine = (i, value) => {
    setForm((f) => ({ ...f, lines: f.lines.map((l, k) => (k === i ? value : l)) }));
    setErrors((e) => ({ ...e, [`line${i + 1}`]: undefined }));
  };

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { ...form, id: slide.id ?? null },
      {
        onSuccess: ({ id }) => {
          setBase(form);
          toast.success(isNew ? t('banners:slideAdded') : t('banners:slideSaved'));
          if (isNew) navigate(`/banners/slides/${id}`, { replace: true });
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
        to="/banners"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('banners:homeBanners')}
      </Link>
      <h1 className="mb-6 font-serif text-3xl text-ink sm:text-4xl">
        {isNew ? t('banners:addASlide') : t('banners:slideNumber', { n: number })}
      </h1>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <Card title={t('banners:wordsAndButton')}>
              <div className="space-y-5">
                <Input
                  label={t('banners:smallLineAboveOptional')}
                  value={form.eyebrow}
                  onChange={(e) => set('eyebrow', e.target.value)}
                  maxLength={40}
                  placeholder={t('banners:eGFestiveEdit2026')}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label={t('banners:headingFirstLine')}
                    value={form.lines[0]}
                    onChange={(e) => setLine(0, e.target.value)}
                    maxLength={24}
                    error={errors.line1}
                    placeholder={t('banners:eGTheSilk')}
                  />
                  <Input
                    label={t('banners:secondLineOptional')}
                    value={form.lines[1]}
                    onChange={(e) => setLine(1, e.target.value)}
                    maxLength={24}
                    error={errors.line2}
                    placeholder={t('banners:eGStory')}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label={t('banners:buttonText')}
                    value={form.cta}
                    onChange={(e) => set('cta', e.target.value)}
                    maxLength={28}
                    error={errors.cta}
                    placeholder={t('banners:eGShopSarees')}
                  />
                  <LinkPicker value={form.to} onChange={(to) => set('to', to)} error={errors.to} />
                </div>
              </div>
            </Card>

            <Card title={t('banners:photos')}>
              <div className="space-y-8">
                <ImageField
                  purpose="banners"
                  label={t('banners:computerPhoto')}
                  value={form.image}
                  onChange={(v) => set('image', v)}
                  error={errors.image}
                  where={t('banners:fillsTheTopOfThe')}
                  size={t('common:uploadSizes.landscape1080')}
                  rules={{ ratio: 16 / 9, minWidth: 1600 }}
                />
                <ImageField
                  purpose="banners"
                  label={t('banners:phonePhotoOptional')}
                  value={form.mobileImage}
                  onChange={(v) => set('mobileImage', v)}
                  where={t('banners:usedOnPhonesInsteadWithout')}
                  size={t('common:uploadSizes.portrait1350')}
                  rules={{ ratio: 4 / 5, minWidth: 900 }}
                />
              </div>
            </Card>

            <Card title={t('banners:whenItShows')}>
              <div className="space-y-5">
                <Checkbox
                  label={t('banners:showThisSlide')}
                  checked={form.visible}
                  onChange={(e) => set('visible', e.target.checked)}
                />
                {errors.visible && <p className="-mt-3 text-xs text-danger">{errors.visible}</p>}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    type="date"
                    label={t('banners:fromOptional')}
                    value={form.startsOn ?? ''}
                    onChange={(e) => set('startsOn', e.target.value || null)}
                  />
                  <Input
                    type="date"
                    label={t('banners:untilOptional')}
                    value={form.endsOn ?? ''}
                    onChange={(e) => set('endsOn', e.target.value || null)}
                    error={errors.endsOn}
                  />
                </div>
                <p className="text-xs text-muted">
                  <Trans
                    t={t}
                    i18nKey="banners:forASaleOrA"
                    values={{ state: t(`banners:state.${state.id}`) }}
                    components={{ b: <span className="font-medium text-ink" /> }}
                  />
                </p>
              </div>
            </Card>

            {!isNew && (
              <Card title={t('banners:deleteSlide')}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-danger"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 className="size-4" /> {t('banners:deleteThisSlide')}
                </Button>
              </Card>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card title={t('banners:preview')} description={t('banners:howItLooksOnThe')}>
              <p className="mb-2 text-xs text-muted">{t('banners:onAComputer')}</p>
              <SlidePreview slide={form} />
              <p className="mt-5 mb-2 text-xs text-muted">{t('banners:onAPhone')}</p>
              <SlidePreview slide={form} device="phone" />
            </Card>
          </aside>
        </div>
        <SaveBar
          dirty={dirty}
          isNew={isNew}
          saving={save.isPending}
          onUndo={() => setForm(base)}
          label={isNew ? t('banners:addSlide') : t('banners:saveChanges')}
        />
      </form>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title={t('banners:deleteThisSlide2')}
        description={t('banners:itDisappearsFromTheHome')}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            {t('banners:keepIt')}
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(slide.id, {
                onSuccess: () => {
                  toast.success(t('banners:slideDeleted'));
                  setBase(form);
                  navigate('/banners', { replace: true, state: { leave: true } });
                },
                onError: (e) => {
                  setConfirm(false);
                  toast.error(e.message);
                },
              })
            }
          >
            {t('banners:delete')}
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function SlideEditorPage() {
  const { t } = useTranslation('banners');
  const { id } = useParams();
  const { data, isPending } = useHome();
  if (!id) return <SlideForm slide={BLANK} />;
  if (isPending) return <Skeleton className="h-96" />;
  const index = data.slides.findIndex((s) => s.id === id);
  if (index < 0) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title={t('banners:slideNotFound')}
          description={t('banners:itMayHaveBeenDeleted')}
          action={
            <Button as={Link} to="/banners" variant="outline">
              {t('banners:backToHomeBanners')}
            </Button>
          }
        />
      </div>
    );
  }
  return <SlideForm key={id} slide={data.slides[index]} number={index + 1} />;
}
