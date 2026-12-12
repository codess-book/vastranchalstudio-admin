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
          toast.success(isNew ? 'Reel added' : 'Reel saved');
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
        <ArrowLeft className="size-4" /> Reels
      </Link>
      <h1 className="mb-6 font-serif text-3xl text-ink sm:text-4xl">
        {isNew ? 'Add a reel' : `Reel ${number}`}
      </h1>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Card title="Video">
              <div className="space-y-8">
                <VideoField
                  label="Video"
                  value={{ video: form.video, poster: form.poster }}
                  onChange={set}
                  error={errors.video}
                  where="Plays silently in the “Watch & shop” row of the home page. Tapping it opens the full video with sound."
                  size="vertical 9:16 (1080 × 1920), MP4, up to 60 seconds and 100 MB. Your Instagram reel file works as it is."
                />
                {form.video && (
                  <ImageField
                    purpose="reels"
                    label="Cover photo"
                    value={form.poster}
                    onChange={(poster) => set({ poster })}
                    where="Shown while the video loads, and to people who turn off moving pictures. We took a frame from your video: upload a photo to choose your own."
                    size="1080 × 1920 portrait."
                    rules={{ ratio: 9 / 16, minWidth: 720 }}
                  />
                )}
              </div>
            </Card>

            <Card title="Words">
              <div className="space-y-5">
                <Input
                  label="Line on the video"
                  value={form.caption}
                  onChange={(e) => set({ caption: e.target.value })}
                  maxLength={80}
                  error={errors.caption}
                  placeholder="e.g. Temple-border silk, draped for the festive season"
                  hint="Short and simple. Long lines are cut after two rows."
                />
                <Input
                  label="Instagram link (optional)"
                  type="url"
                  value={form.instagramUrl}
                  onChange={(e) => set({ instagramUrl: e.target.value })}
                  error={errors.instagramUrl}
                  placeholder="https://www.instagram.com/reel/…"
                  hint="Adds a “View on Instagram” link under the full video. On Instagram, tap ⋯ → Copy link."
                />
              </div>
            </Card>

            <Card
              title={`Products in the video (${form.productIds.length} of ${MAX_TAGS})`}
              description="Shoppers buy these straight from the video. Only live products can be tagged."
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

            <Card title="Show on the website">
              <Checkbox
                label="Show this reel on the home page"
                checked={form.visible}
                onChange={(e) => set({ visible: e.target.checked })}
              />
              <p className="mt-2 text-xs text-muted">
                Turn it off to hide it for now without deleting it.
              </p>
            </Card>

            {!isNew && (
              <Card title="Delete reel">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-danger"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 className="size-4" /> Delete this reel
                </Button>
              </Card>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card title="Preview" description="How the card looks on the home page.">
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
          label={isNew ? 'Add reel' : 'Save changes'}
        />
      </form>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this reel?"
        description="It disappears from the home page straight away. Your Instagram post isn’t touched."
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(reel.id, {
                onSuccess: () => {
                  toast.success('Reel deleted');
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
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function ReelEditorPage() {
  const { id } = useParams();
  const { data, isPending } = useReels();
  if (!id) return <ReelForm reel={BLANK} />;
  if (isPending) return <Skeleton className="h-96" />;
  const index = data.findIndex((r) => r.id === id);
  if (index < 0) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title="Reel not found"
          description="It may have been deleted."
          action={
            <Button as={Link} to="/reels" variant="outline">
              Back to reels
            </Button>
          }
        />
      </div>
    );
  }
  return <ReelForm key={id} reel={data[index]} number={index + 1} />;
}
