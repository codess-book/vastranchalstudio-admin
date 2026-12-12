import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { PageBody, StarHeading } from '@/components/content/PagePreviews';
import { ImageField } from '@/components/media/ImageField';
import { StoredImage } from '@/components/media/StoredImage';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { usePages, useSaveAbout } from '@/features/pages/pagesApi';
import { useDraft } from '@/lib/useDraft';

const STARS_HINT = 'Put *stars* around words to make them gold and italic.';

function AboutForm({ about }) {
  const save = useSaveAbout();
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(about);
  const set = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors({});
  };
  const setValue = (i, key, value) => {
    setDraft((d) => ({
      ...d,
      values: d.values.map((v, k) => (k === i ? { ...v, [key]: value } : v)),
    }));
    setErrors({});
  };
  const setClosing = (key, value) => {
    setDraft((d) => ({ ...d, closing: { ...d.closing, [key]: value } }));
    setErrors({});
  };

  const submit = (e) => {
    e.preventDefault();
    save.mutate(draft, {
      onSuccess: (clean) => {
        saved(clean);
        toast.success('About us saved');
      },
      onError: (err) => {
        if (err.field) setErrors({ [err.field]: err.message });
        toast.error(err.message);
      },
    });
  };

  return (
    <>
      <Link
        to="/pages"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> Pages
      </Link>
      <h1 className="mb-1 font-serif text-3xl text-ink sm:text-4xl">About us</h1>
      <p className="mb-6 text-sm text-muted">On your website at /pages/about.</p>

      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0 space-y-6">
            <Card
              title="Your story"
              description="The first part of the page: a photo with your story beside it."
            >
              <div className="space-y-5">
                <ImageField
                  label="Photo"
                  value={draft.image}
                  onChange={(v) => set('image', v)}
                  error={errors.image}
                  where="Beside your story, with a rounded top. Keep the subject in the middle."
                  size="1200 × 1500 portrait."
                  rules={{ ratio: 4 / 5, minWidth: 900 }}
                />
                <Input
                  label="Small line above (optional)"
                  value={draft.eyebrow}
                  onChange={(e) => set('eyebrow', e.target.value)}
                  error={errors.eyebrow}
                  maxLength={40}
                />
                <Input
                  label="Heading"
                  value={draft.heading}
                  onChange={(e) => set('heading', e.target.value)}
                  error={errors.heading}
                  maxLength={80}
                  hint={STARS_HINT}
                />
                <Textarea
                  label="Your story"
                  value={draft.text}
                  onChange={(e) => set('text', e.target.value)}
                  error={errors.text}
                  rows={7}
                  maxLength={1500}
                  count={draft.text.length}
                  hint="A blank line starts a new paragraph. Two or three short paragraphs read best."
                />
              </div>
            </Card>

            <Card
              title="What you stand for"
              description="Four short points in a row, each with its own small icon (the icons stay the same)."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                {draft.values.map((v, i) => (
                  <div key={i} className="space-y-3 border-l-2 border-gold-light pl-4">
                    <Input
                      label={`Point ${i + 1}`}
                      value={v.title}
                      onChange={(e) => setValue(i, 'title', e.target.value)}
                      error={errors[`values.${i}.title`]}
                      maxLength={40}
                    />
                    <Textarea
                      label="A line about it"
                      value={v.text}
                      onChange={(e) => setValue(i, 'text', e.target.value)}
                      error={errors[`values.${i}.text`]}
                      rows={3}
                      maxLength={160}
                      count={v.text.length}
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card
              title="Closing invitation"
              description="The dark box at the end, with “Shop the collection” and “Talk to us” buttons."
            >
              <div className="space-y-5">
                <Input
                  label="Heading"
                  value={draft.closing.heading}
                  onChange={(e) => setClosing('heading', e.target.value)}
                  error={errors['closing.heading']}
                  maxLength={60}
                  hint={STARS_HINT}
                />
                <Input
                  label="Line under it (optional)"
                  value={draft.closing.text}
                  onChange={(e) => setClosing('text', e.target.value)}
                  error={errors['closing.text']}
                  maxLength={160}
                />
              </div>
            </Card>
          </div>

          <aside className="xl:sticky xl:top-24 xl:max-h-[calc(100dvh-8rem)] xl:self-start xl:overflow-y-auto">
            <Card title="Preview">
              {draft.image?.url && (
                <StoredImage
                  src={draft.image.url}
                  width={192}
                  alt=""
                  className="mx-auto mb-5 aspect-[4/5] w-48 rounded-t-full object-cover"
                />
              )}
              {draft.eyebrow && (
                <p className="text-[10px] font-medium tracking-[0.3em] text-gold-dark uppercase">
                  {draft.eyebrow}
                </p>
              )}
              <StarHeading text={draft.heading || 'Heading'} className="mt-2 text-2xl" />
              <PageBody text={draft.text} className="mt-3" />
              <ul className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-center">
                {draft.values.map((v, i) => (
                  <li key={i}>
                    <p className="font-serif text-base text-ink">{v.title}</p>
                    <p className="mt-1 text-xs text-muted">{v.text}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-6 bg-primary px-4 py-6 text-center">
                <StarHeading
                  text={draft.closing.heading || 'Heading'}
                  className="text-xl text-cream"
                />
                {draft.closing.text && (
                  <p className="mt-2 text-xs text-cream/80">{draft.closing.text}</p>
                )}
              </div>
            </Card>
          </aside>
        </div>
        <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
      </form>
    </>
  );
}

export default function AboutEditorPage() {
  const { data, isPending } = usePages();
  if (isPending) return <Skeleton className="h-96" />;
  return <AboutForm about={data.about} />;
}
