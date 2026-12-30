import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, CalendarClock, Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import {
  EditPreview,
  BrandLinePreview,
  SlidePreview,
  StoryPreview,
} from '@/components/content/HomePreviews';
import { LinkPicker } from '@/components/content/LinkPicker';
import { ImageField } from '@/components/media/ImageField';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { QueueTabs } from '@/components/ui/QueueTabs';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  MAX_SLIDES,
  slideState,
  useHome,
  useMoveSlide,
  useSaveBags,
  useSaveBrandLine,
  useSaveEdits,
  useSaveStory,
} from '@/features/home/homeApi';
import { useDraft } from '@/lib/useDraft';
import { cn } from '@/utils/cn';

/** Parts of the home page; words in banners:tabs.<id>. */
const TABS = ['slides', 'brand', 'bags', 'edits', 'story'];
/** The four portraits under the brand line, left to right. */
const PANEL_PHOTOS = ['first', 'second', 'third', 'fourth'];
const shortDate = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const failed = (setErrors) => (err) => {
  if (err.field) setErrors({ [err.field]: err.message });
  toast.error(err.message);
};

function StatePill({ slide }) {
  const { t } = useTranslation('banners');
  const state = slideState(slide);
  const dates =
    slide.startsOn || slide.endsOn
      ? [
          slide.startsOn && t('banners:from', { date: shortDate(slide.startsOn) }),
          slide.endsOn && t('banners:until', { date: shortDate(slide.endsOn) }),
        ]
          .filter(Boolean)
          .join(' ')
      : null;
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs">
      <span
        className={cn(
          'rounded-full px-2 py-0.5 font-medium',
          state.live ? 'bg-success/10 text-success' : 'bg-cream-dark text-ink',
        )}
      >
        {t(`banners:state.${state.id}`)}
      </span>
      {dates && (
        <span className="inline-flex items-center gap-1 text-muted">
          <CalendarClock className="size-3.5" /> {dates}
        </span>
      )}
    </span>
  );
}

function Slides({ slides }) {
  const { t } = useTranslation('banners');
  const move = useMoveSlide();
  const full = slides.length >= MAX_SLIDES;
  return (
    <Card
      title={`Slides (${slides.length})`}
      description={t('banners:theBigPhotosAtThe')}
      action={
        <Button
          {...(full ? { disabled: true } : { as: Link, to: '/banners/slides/new' })}
          variant="gold"
          size="sm"
          className="shrink-0"
        >
          <Plus className="size-4" /> {t('banners:addSlide')}
        </Button>
      }
      bodyClassName="p-0"
    >
      {slides.length === 0 && (
        <p className="px-5 py-8 text-center text-sm text-muted">
          {t('banners:noSlidesYetUntilYou')}
        </p>
      )}
      <ul className="divide-y divide-line">
        {slides.map((slide, i) => (
          <li key={slide.id} className="flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
            <span className="flex flex-col">
              <button
                type="button"
                aria-label={t('banners:moveUp', { n: i + 1 })}
                disabled={i === 0 || move.isPending}
                onClick={() => move.mutate({ id: slide.id, by: -1 })}
                className="p-1 text-muted hover:text-ink disabled:opacity-25"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                aria-label={t('banners:moveDown', { n: i + 1 })}
                disabled={i === slides.length - 1 || move.isPending}
                onClick={() => move.mutate({ id: slide.id, by: 1 })}
                className="p-1 text-muted hover:text-ink disabled:opacity-25"
              >
                <ArrowDown className="size-4" />
              </button>
            </span>
            <SlidePreview
              slide={slide}
              className={cn('w-32 shrink-0 sm:w-44', !slideState(slide).live && 'opacity-50')}
            />
            <Link to={`/banners/slides/${slide.id}`} className="group min-w-0 flex-1">
              <span className="block text-xs text-muted">
                {t('banners:slide')} {i + 1}
              </span>
              <span className="block font-medium text-ink group-hover:text-gold-dark group-hover:underline">
                {slide.lines.filter(Boolean).join(' ')}
              </span>
              <span className="mb-1 block truncate text-xs text-muted">
                “{slide.cta}” → {slide.to}
              </span>
              <StatePill slide={slide} />
            </Link>
            <Button as={Link} to={`/banners/slides/${slide.id}`} variant="outline" size="sm">
              {t('banners:edit')}
            </Button>
          </li>
        ))}
      </ul>
      {full && (
        <p className="border-t border-line px-5 py-3 text-xs text-muted">
          {t('banners:theSlideshowIsFull', { max: MAX_SLIDES })}
        </p>
      )}
    </Card>
  );
}

function BrandLineForm({ brandLine }) {
  const { t } = useTranslation('banners');
  const save = useSaveBrandLine();
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(brandLine);
  const set = (key) => (e) => setDraft((d) => ({ ...d, [key]: e.target.value }));
  const photos = draft.photos ?? [];
  const setPhoto = (i) => (value) =>
    setDraft((d) => {
      const next = [...(d.photos ?? [])];
      next[i] = value;
      return { ...d, photos: next };
    });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(draft, {
          onSuccess: () => {
            saved();
            toast.success(t('banners:brandLineSaved'));
          },
          onError: failed(setErrors),
        });
      }}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('banners:brandLine')} description={t('banners:oneLargeSentenceUnderThe')}>
          <div className="space-y-5">
            <Input
              label={t('banners:smallLineAbove')}
              value={draft.eyebrow}
              onChange={set('eyebrow')}
              maxLength={50}
              error={errors.eyebrow}
            />
            <Textarea
              label={t('banners:theSentence')}
              value={draft.text}
              onChange={set('text')}
              rows={4}
              maxLength={180}
              error={errors.text}
              hint={t('banners:starsHint')}
            />
          </div>
        </Card>
        <Card title={t('banners:preview')}>
          <BrandLinePreview brandLine={draft} />
        </Card>
        <Card
          title={t('banners:panelPhotos')}
          description={t('banners:panelPhotosHelp')}
          className="lg:col-span-2"
        >
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {PANEL_PHOTOS.map((slot, i) => (
              <ImageField
                key={slot}
                purpose="banners"
                label={t(`banners:panel.${slot}`)}
                value={photos[i] ?? null}
                onChange={setPhoto(i)}
                error={errors[`photos.${i}`]}
                where={t('banners:panelWhere', { n: i + 1 })}
                size={t('common:uploadSizes.portrait1600')}
                rules={{ ratio: 3 / 4, minWidth: 900 }}
              />
            ))}
          </div>
        </Card>
      </div>
      <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
    </form>
  );
}

/** "The bag edit": its words; the bags themselves are the live products in the Bags menu. */
function BagsForm({ bags }) {
  const { t } = useTranslation('banners');
  const save = useSaveBags();
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(bags);
  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const setLine = (i, value) =>
    setDraft((d) => ({ ...d, heading: d.heading.map((l, k) => (k === i ? value : l)) }));
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(draft, {
          onSuccess: () => {
            saved();
            toast.success(t('banners:bagsSaved'));
          },
          onError: failed(setErrors),
        });
      }}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('banners:bagEdit')} description={t('banners:bagEditHelp')}>
          <div className="space-y-5">
            <Checkbox
              label={t('banners:showBagEdit')}
              checked={draft.visible}
              onChange={(e) => set('visible', e.target.checked)}
            />
            <Input
              label={t('banners:smallLineAbove')}
              value={draft.eyebrow}
              onChange={(e) => set('eyebrow', e.target.value)}
              maxLength={40}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('banners:headingFirstLine')}
                value={draft.heading[0]}
                onChange={(e) => setLine(0, e.target.value)}
                maxLength={24}
                error={errors['heading.0']}
              />
              <Input
                label={t('banners:headingSecondLine')}
                value={draft.heading[1]}
                onChange={(e) => setLine(1, e.target.value)}
                maxLength={24}
                error={errors['heading.1']}
              />
            </div>
            <p className="-mt-2 text-xs text-muted">{t('banners:starsHint')}</p>
            <Textarea
              label={t('banners:shortDescription')}
              value={draft.text}
              onChange={(e) => set('text', e.target.value)}
              rows={3}
              maxLength={200}
            />
          </div>
        </Card>
        <Card title={t('banners:whichBags')}>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-ink">
            <li>{t('banners:bagsStep1')}</li>
            <li>{t('banners:bagsStep2')}</li>
            <li>{t('banners:bagsStep3')}</li>
          </ol>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button as={Link} to="/categories/new" size="sm" variant="outline">
              {t('banners:addBagCategory')}
            </Button>
            <Button as={Link} to="/products/new" size="sm" variant="outline">
              {t('banners:addBag')}
            </Button>
          </div>
        </Card>
      </div>
      <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
    </form>
  );
}

function EditsForm({ edits }) {
  const { t } = useTranslation('banners');
  const save = useSaveEdits();
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(edits);
  const set = (i, key, value) =>
    setDraft((list) => list.map((e, k) => (k === i ? { ...e, [key]: value } : e)));
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(draft, {
          onSuccess: () => {
            saved();
            toast.success(t('banners:editsSaved'));
          },
          onError: failed(setErrors),
        });
      }}
    >
      <p className="mb-4 text-sm text-muted">{t('banners:twoBigPhotosSideBy')}</p>
      <div className="grid gap-6 xl:grid-cols-2">
        {draft.map((edit, i) => (
          <Card key={edit.id} title={i === 0 ? t('banners:leftEthnic') : t('banners:rightWestern')}>
            <div className="space-y-5">
              <Input
                label={t('banners:smallLineAbove')}
                value={edit.eyebrow}
                onChange={(e) => set(i, 'eyebrow', e.target.value)}
                maxLength={40}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('banners:heading')}
                  value={edit.title}
                  onChange={(e) => set(i, 'title', e.target.value)}
                  maxLength={30}
                  error={errors[`${i}.title`]}
                />
                <Input
                  label={t('banners:highlightedWords')}
                  value={edit.emphasis}
                  onChange={(e) => set(i, 'emphasis', e.target.value)}
                  maxLength={30}
                  hint={t('banners:shownAfterTheHeadingIn')}
                />
              </div>
              <Textarea
                label={t('banners:shortDescription')}
                value={edit.text}
                onChange={(e) => set(i, 'text', e.target.value)}
                rows={2}
                maxLength={160}
              />
              <LinkPicker
                value={edit.to}
                onChange={(to) => set(i, 'to', to)}
                error={errors[`${i}.to`]}
              />
              <ImageField
                purpose="banners"
                label={t('banners:photo')}
                value={edit.image}
                onChange={(v) => set(i, 'image', v)}
                error={errors[`${i}.image`]}
                where={t(i === 0 ? 'banners:whereLeft' : 'banners:whereRight')}
                size={t('common:uploadSizes.portrait1500')}
                rules={{ ratio: 4 / 5, minWidth: 900 }}
                preview={() => <EditPreview edit={edit} className="w-56" />}
              />
            </div>
          </Card>
        ))}
      </div>
      <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
    </form>
  );
}

function StoryForm({ story }) {
  const { t } = useTranslation('banners');
  const save = useSaveStory();
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(story);
  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(draft, {
          onSuccess: () => {
            saved();
            toast.success(t('banners:brandStorySaved'));
          },
          onError: failed(setErrors),
        });
      }}
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title={t('banners:brandStory')} description={t('banners:aPhotoAndAFew')}>
          <div className="space-y-5">
            <Input
              label={t('banners:smallLineAbove')}
              value={draft.eyebrow}
              onChange={(e) => set('eyebrow', e.target.value)}
              maxLength={40}
            />
            <Input
              label={t('banners:heading')}
              value={draft.heading}
              onChange={(e) => set('heading', e.target.value)}
              maxLength={80}
              error={errors.heading}
              hint={t('banners:starsHint')}
            />
            <Textarea
              label={t('banners:text')}
              value={draft.text}
              onChange={(e) => set('text', e.target.value)}
              rows={5}
              maxLength={500}
              error={errors.text}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('banners:buttonText')}
                value={draft.cta}
                onChange={(e) => set('cta', e.target.value)}
                maxLength={28}
              />
              <LinkPicker value={draft.to} onChange={(to) => set('to', to)} error={errors.to} />
            </div>
            <ImageField
              purpose="banners"
              label={t('banners:photo')}
              value={draft.image}
              onChange={(v) => set('image', v)}
              error={errors.image}
              where={t('banners:besideTheBrandStoryText')}
              size={t('common:uploadSizes.portrait1500')}
              rules={{ ratio: 4 / 5, minWidth: 900 }}
            />
          </div>
        </Card>
        <Card title={t('banners:preview')}>
          <StoryPreview story={draft} />
        </Card>
      </div>
      <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
    </form>
  );
}

export default function BannersPage() {
  const { t } = useTranslation('banners');
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'slides';
  const { data, isPending } = useHome();

  return (
    <>
      <PageHeader title={t('banners:homeBanners')} description={t('banners:thePhotosAndWordsOn')} />
      <QueueTabs
        label={t('banners:homePagePart')}
        tabs={TABS.map((id) => ({ id, label: t(`banners:tabs.${id}`) }))}
        value={tab}
        onChange={(id) => setParams(id === 'slides' ? {} : { tab: id })}
      />
      {isPending ? (
        <Skeleton className="h-96" />
      ) : tab === 'slides' ? (
        <Slides slides={data.slides} />
      ) : tab === 'brand' ? (
        <BrandLineForm brandLine={data.brandLine} />
      ) : tab === 'bags' ? (
        <BagsForm bags={data.bags} />
      ) : tab === 'edits' ? (
        <EditsForm edits={data.edits} />
      ) : (
        <StoryForm story={data.story} />
      )}
    </>
  );
}
