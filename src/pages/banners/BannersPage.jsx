import { ArrowDown, ArrowUp, CalendarClock, Plus } from 'lucide-react';
import { useState } from 'react';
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
  useSaveBrandLine,
  useSaveEdits,
  useSaveStory,
} from '@/features/home/homeApi';
import { cn } from '@/utils/cn';

const TABS = [
  { id: 'slides', label: 'Slideshow' },
  { id: 'brand', label: 'Brand line' },
  { id: 'edits', label: 'Ethnic & Western edits' },
  { id: 'story', label: 'Brand story' },
];

const STARS_HINT = 'Put *stars* around a word to make it gold and italic, like *tradition*.';
const shortDate = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** Local copy of saved content, with "changed?" and the field errors from saving. */
function useDraft(saved) {
  const [base, setBase] = useState(saved);
  const [draft, setDraft] = useState(saved);
  const [errors, setErrors] = useState({});
  return {
    draft,
    setDraft,
    errors,
    setErrors,
    dirty: JSON.stringify(draft) !== JSON.stringify(base),
    undo: () => {
      setDraft(base);
      setErrors({});
    },
    saved: () => setBase(draft),
  };
}

const failed = (setErrors) => (err) => {
  if (err.field) setErrors({ [err.field]: err.message });
  toast.error(err.message);
};

function StatePill({ slide }) {
  const state = slideState(slide);
  const dates =
    slide.startsOn || slide.endsOn
      ? [
          slide.startsOn && `from ${shortDate(slide.startsOn)}`,
          slide.endsOn && `until ${shortDate(slide.endsOn)}`,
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
        {state.label}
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
  const move = useMoveSlide();
  const full = slides.length >= MAX_SLIDES;
  return (
    <Card
      title={`Slides (${slides.length})`}
      description="The big photos at the top of the home page, in this order. They change every few seconds. 3 to 5 work best."
      action={
        <Button
          {...(full ? { disabled: true } : { as: Link, to: '/banners/slides/new' })}
          variant="gold"
          size="sm"
          className="shrink-0"
        >
          <Plus className="size-4" /> Add slide
        </Button>
      }
      bodyClassName="p-0"
    >
      <ul className="divide-y divide-line">
        {slides.map((slide, i) => (
          <li key={slide.id} className="flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
            <span className="flex flex-col">
              <button
                type="button"
                aria-label={`Move slide ${i + 1} up`}
                disabled={i === 0 || move.isPending}
                onClick={() => move.mutate({ id: slide.id, by: -1 })}
                className="p-1 text-muted hover:text-ink disabled:opacity-25"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                aria-label={`Move slide ${i + 1} down`}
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
              <span className="block text-xs text-muted">Slide {i + 1}</span>
              <span className="block font-medium text-ink group-hover:text-gold-dark group-hover:underline">
                {slide.lines.filter(Boolean).join(' ')}
              </span>
              <span className="mb-1 block truncate text-xs text-muted">
                “{slide.cta}” → {slide.to}
              </span>
              <StatePill slide={slide} />
            </Link>
            <Button as={Link} to={`/banners/slides/${slide.id}`} variant="outline" size="sm">
              Edit
            </Button>
          </li>
        ))}
      </ul>
      {full && (
        <p className="border-t border-line px-5 py-3 text-xs text-muted">
          The slideshow is full ({MAX_SLIDES} slides). Delete one to add another.
        </p>
      )}
    </Card>
  );
}

function BrandLineForm({ brandLine }) {
  const save = useSaveBrandLine();
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(brandLine);
  const set = (key) => (e) => setDraft((d) => ({ ...d, [key]: e.target.value }));
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(draft, {
          onSuccess: () => {
            saved();
            toast.success('Brand line saved');
          },
          onError: failed(setErrors),
        });
      }}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Brand line"
          description="One large sentence under the slideshow. The words light up as people scroll."
        >
          <div className="space-y-5">
            <Input
              label="Small line above"
              value={draft.eyebrow}
              onChange={set('eyebrow')}
              maxLength={50}
              error={errors.eyebrow}
            />
            <Textarea
              label="The sentence"
              value={draft.text}
              onChange={set('text')}
              rows={4}
              maxLength={180}
              error={errors.text}
              hint={STARS_HINT}
            />
          </div>
        </Card>
        <Card title="Preview">
          <BrandLinePreview brandLine={draft} />
        </Card>
      </div>
      <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
    </form>
  );
}

function EditsForm({ edits }) {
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
            toast.success('Edits saved');
          },
          onError: failed(setErrors),
        });
      }}
    >
      <p className="mb-4 text-sm text-muted">
        Two big photos side by side on the home page, each with a short line and a “Shop the edit”
        button.
      </p>
      <div className="grid gap-6 xl:grid-cols-2">
        {draft.map((edit, i) => (
          <Card key={edit.id} title={i === 0 ? 'Left: ethnic' : 'Right: western'}>
            <div className="space-y-5">
              <Input
                label="Small line above"
                value={edit.eyebrow}
                onChange={(e) => set(i, 'eyebrow', e.target.value)}
                maxLength={40}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Heading"
                  value={edit.title}
                  onChange={(e) => set(i, 'title', e.target.value)}
                  maxLength={30}
                  error={errors[`${i}.title`]}
                />
                <Input
                  label="Highlighted words"
                  value={edit.emphasis}
                  onChange={(e) => set(i, 'emphasis', e.target.value)}
                  maxLength={30}
                  hint="Shown after the heading, in gold italics."
                />
              </div>
              <Textarea
                label="Short description"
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
                label="Photo"
                value={edit.image}
                onChange={(v) => set(i, 'image', v)}
                error={errors[`${i}.image`]}
                where={`The ${i === 0 ? 'left' : 'right'} half of the edits section on the home page.`}
                size="1200 × 1500 portrait."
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
            toast.success('Brand story saved');
          },
          onError: failed(setErrors),
        });
      }}
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card
          title="Brand story"
          description="A photo and a few lines about who you are, near the end of the home page."
        >
          <div className="space-y-5">
            <Input
              label="Small line above"
              value={draft.eyebrow}
              onChange={(e) => set('eyebrow', e.target.value)}
              maxLength={40}
            />
            <Input
              label="Heading"
              value={draft.heading}
              onChange={(e) => set('heading', e.target.value)}
              maxLength={80}
              error={errors.heading}
              hint={STARS_HINT}
            />
            <Textarea
              label="Text"
              value={draft.text}
              onChange={(e) => set('text', e.target.value)}
              rows={5}
              maxLength={500}
              error={errors.text}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Button text"
                value={draft.cta}
                onChange={(e) => set('cta', e.target.value)}
                maxLength={28}
              />
              <LinkPicker value={draft.to} onChange={(to) => set('to', to)} error={errors.to} />
            </div>
            <ImageField
              label="Photo"
              value={draft.image}
              onChange={(v) => set('image', v)}
              error={errors.image}
              where="Beside the brand story text on the home page."
              size="1200 × 1500 portrait."
              rules={{ ratio: 4 / 5, minWidth: 900 }}
            />
          </div>
        </Card>
        <Card title="Preview">
          <StoryPreview story={draft} />
        </Card>
      </div>
      <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
    </form>
  );
}

export default function BannersPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'slides';
  const { data, isPending } = useHome();

  return (
    <>
      <PageHeader
        title="Home banners"
        description="The photos and words on your home page. Changes show on the website as soon as you save."
      />
      <QueueTabs
        label="Home page part"
        tabs={TABS}
        value={tab}
        onChange={(id) => setParams(id === 'slides' ? {} : { tab: id })}
      />
      {isPending ? (
        <Skeleton className="h-96" />
      ) : tab === 'slides' ? (
        <Slides slides={data.slides} />
      ) : tab === 'brand' ? (
        <BrandLineForm brandLine={data.brandLine} />
      ) : tab === 'edits' ? (
        <EditsForm edits={data.edits} />
      ) : (
        <StoryForm story={data.story} />
      )}
    </>
  );
}
