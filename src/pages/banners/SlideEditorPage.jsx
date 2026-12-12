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
          toast.success(isNew ? 'Slide added' : 'Slide saved');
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
        <ArrowLeft className="size-4" /> Home banners
      </Link>
      <h1 className="mb-6 font-serif text-3xl text-ink sm:text-4xl">
        {isNew ? 'Add a slide' : `Slide ${number}`}
      </h1>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <Card title="Words and button">
              <div className="space-y-5">
                <Input
                  label="Small line above (optional)"
                  value={form.eyebrow}
                  onChange={(e) => set('eyebrow', e.target.value)}
                  maxLength={40}
                  placeholder="e.g. Festive Edit 2026"
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Heading, first line"
                    value={form.lines[0]}
                    onChange={(e) => setLine(0, e.target.value)}
                    maxLength={24}
                    error={errors.line1}
                    placeholder="e.g. The Silk"
                  />
                  <Input
                    label="Second line (optional)"
                    value={form.lines[1]}
                    onChange={(e) => setLine(1, e.target.value)}
                    maxLength={24}
                    error={errors.line2}
                    placeholder="e.g. Story"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Button text"
                    value={form.cta}
                    onChange={(e) => set('cta', e.target.value)}
                    maxLength={28}
                    error={errors.cta}
                    placeholder="e.g. Shop sarees"
                  />
                  <LinkPicker value={form.to} onChange={(to) => set('to', to)} error={errors.to} />
                </div>
              </div>
            </Card>

            <Card title="Photos">
              <div className="space-y-8">
                <ImageField
                  purpose="banners"
                  label="Computer photo"
                  value={form.image}
                  onChange={(v) => set('image', v)}
                  error={errors.image}
                  where="Fills the top of the home page on computers and tablets. Words sit on the left, so keep the person on the right."
                  size="1920 × 1080 landscape."
                  rules={{ ratio: 16 / 9, minWidth: 1600 }}
                />
                <ImageField
                  purpose="banners"
                  label="Phone photo (optional)"
                  value={form.mobileImage}
                  onChange={(v) => set('mobileImage', v)}
                  where="Used on phones instead. Without it, phones show the middle of the computer photo."
                  size="1080 × 1350 portrait."
                  rules={{ ratio: 4 / 5, minWidth: 900 }}
                />
              </div>
            </Card>

            <Card title="When it shows">
              <div className="space-y-5">
                <Checkbox
                  label="Show this slide"
                  checked={form.visible}
                  onChange={(e) => set('visible', e.target.checked)}
                />
                {errors.visible && <p className="-mt-3 text-xs text-danger">{errors.visible}</p>}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    type="date"
                    label="From (optional)"
                    value={form.startsOn ?? ''}
                    onChange={(e) => set('startsOn', e.target.value || null)}
                  />
                  <Input
                    type="date"
                    label="Until (optional)"
                    value={form.endsOn ?? ''}
                    onChange={(e) => set('endsOn', e.target.value || null)}
                    error={errors.endsOn}
                  />
                </div>
                <p className="text-xs text-muted">
                  For a sale or a festival: the slide turns on and off by itself on these days.
                  Right now it is{' '}
                  <span className="font-medium text-ink">{state.label.toLowerCase()}</span>.
                </p>
              </div>
            </Card>

            {!isNew && (
              <Card title="Delete slide">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-danger"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 className="size-4" /> Delete this slide
                </Button>
              </Card>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card title="Preview" description="How it looks on the home page.">
              <p className="mb-2 text-xs text-muted">On a computer</p>
              <SlidePreview slide={form} />
              <p className="mt-5 mb-2 text-xs text-muted">On a phone</p>
              <SlidePreview slide={form} device="phone" />
            </Card>
          </aside>
        </div>
        <SaveBar
          dirty={dirty}
          isNew={isNew}
          saving={save.isPending}
          onUndo={() => setForm(base)}
          label={isNew ? 'Add slide' : 'Save changes'}
        />
      </form>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this slide?"
        description="It disappears from the home page straight away."
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(slide.id, {
                onSuccess: () => {
                  toast.success('Slide deleted');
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
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function SlideEditorPage() {
  const { id } = useParams();
  const { data, isPending } = useHome();
  if (!id) return <SlideForm slide={BLANK} />;
  if (isPending) return <Skeleton className="h-96" />;
  const index = data.slides.findIndex((s) => s.id === id);
  if (index < 0) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title="Slide not found"
          description="It may have been deleted."
          action={
            <Button as={Link} to="/banners" variant="outline">
              Back to home banners
            </Button>
          }
        />
      </div>
    );
  }
  return <SlideForm key={id} slide={data.slides[index]} number={index + 1} />;
}
