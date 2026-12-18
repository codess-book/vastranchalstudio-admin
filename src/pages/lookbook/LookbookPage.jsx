import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { LookbookIntroPreview, LookPreview } from '@/components/content/LookbookPreviews';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Card, PageHeader } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  MAX_LOOKS,
  MIN_LOOKS,
  useLookbook,
  useMoveLook,
  useSaveIntro,
} from '@/features/lookbook/lookbookApi';

const introOf = ({ visible, eyebrow, heading, text }) => ({ visible, eyebrow, heading, text });

function Intro({ lookbook }) {
  const { t } = useTranslation('lookbook');
  const save = useSaveIntro();
  const [base, setBase] = useState(() => introOf(lookbook));
  const [form, setForm] = useState(base);
  const [errors, setErrors] = useState({});
  const dirty = JSON.stringify(form) !== JSON.stringify(base);

  const set = (patch, field) => {
    setForm((f) => ({ ...f, ...patch }));
    if (field) setErrors((e) => ({ ...e, [field]: null }));
  };
  const setLine = (i, value) =>
    set({ heading: form.heading.map((l, k) => (k === i ? value : l)) }, `line${i + 1}`);

  const submit = (e) => {
    e.preventDefault();
    save.mutate(form, {
      onSuccess: () => {
        setBase(form);
        toast.success(t('lookbook:lookbookSaved'));
      },
      onError: (err) => {
        if (err.field) setErrors({ [err.field]: err.message });
        toast.error(err.message);
      },
    });
  };

  return (
    <form onSubmit={submit} noValidate>
      <Card
        title={t('lookbook:wordsAtTheStart')}
        description={t('lookbook:theHeadingAndTextShown')}
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-5">
            <Checkbox
              label={t('lookbook:showTheLookbookOnThe')}
              checked={form.visible}
              onChange={(e) => set({ visible: e.target.checked })}
            />
            <Input
              label={t('lookbook:smallLineAboveOptional')}
              value={form.eyebrow}
              onChange={(e) => set({ eyebrow: e.target.value })}
              maxLength={40}
              placeholder={t('lookbook:eGTheLookbookFestive')}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('lookbook:headingFirstLine')}
                value={form.heading[0]}
                onChange={(e) => setLine(0, e.target.value)}
                maxLength={24}
                error={errors.line1}
                placeholder={t('lookbook:eGTheArt')}
              />
              <Input
                label={t('lookbook:secondLineOptional')}
                value={form.heading[1]}
                onChange={(e) => setLine(1, e.target.value)}
                maxLength={24}
                error={errors.line2}
                placeholder={t('lookbook:eGOfDrape')}
              />
            </div>
            <p className="-mt-2 text-xs text-muted">{t('lookbook:putStarsAroundAWord')}</p>
            <Textarea
              label={t('lookbook:aLineAboutTheLooks')}
              value={form.text}
              onChange={(e) => set({ text: e.target.value })}
              maxLength={200}
              count={form.text.length}
              rows={3}
            />
          </div>
          <div>
            <p className="mb-2 text-xs text-muted">{t('lookbook:preview')}</p>
            <LookbookIntroPreview
              intro={form}
              className={form.visible ? undefined : 'opacity-50'}
            />
            {!form.visible && (
              <p className="mt-2 text-xs text-muted">{t('lookbook:offTheHomePageSkips')}</p>
            )}
          </div>
        </div>
      </Card>
      <SaveBar
        dirty={dirty}
        saving={save.isPending}
        onUndo={() => {
          setForm(base);
          setErrors({});
        }}
      />
    </form>
  );
}

function Looks({ looks }) {
  const { t } = useTranslation('lookbook');
  const move = useMoveLook();
  const full = looks.length >= MAX_LOOKS;
  return (
    <Card
      title={`Looks (${looks.length})`}
      description={t('lookbook:inThisOrderLeftTo')}
      action={
        <Button
          {...(full ? { disabled: true } : { as: Link, to: '/lookbook/looks/new' })}
          variant="gold"
          size="sm"
          className="shrink-0"
        >
          <Plus className="size-4" /> {t('lookbook:addLook')}
        </Button>
      }
    >
      {looks.length < MIN_LOOKS && (
        <p className="mb-4 text-sm text-muted">
          {looks.length === 0 ? t('lookbook:noLooksYet') : ''}
          {t('lookbook:addAtLeast', { min: MIN_LOOKS })}
        </p>
      )}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {looks.map((look, i) => (
          <li key={look.id}>
            <Link
              to={`/lookbook/looks/${look.id}`}
              aria-label={t('lookbook:editLook', { n: i + 1, title: look.title })}
              className="block transition-opacity hover:opacity-90"
            >
              <LookPreview look={look} index={i} />
            </Link>
            <div className="mt-2 flex items-center gap-1">
              <span className="min-w-0 flex-1 truncate text-xs text-muted">
                {t('lookbook:look')} {i + 1}
              </span>
              <button
                type="button"
                aria-label={t('lookbook:moveEarlier', { n: i + 1 })}
                disabled={i === 0 || move.isPending}
                onClick={() => move.mutate({ id: look.id, by: -1 })}
                className="p-1 text-muted hover:text-ink disabled:opacity-25"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label={t('lookbook:moveLater', { n: i + 1 })}
                disabled={i === looks.length - 1 || move.isPending}
                onClick={() => move.mutate({ id: look.id, by: 1 })}
                className="p-1 text-muted hover:text-ink disabled:opacity-25"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function LookbookPage() {
  const { t } = useTranslation('lookbook');
  const { data, isPending } = useLookbook();
  return (
    <>
      <PageHeader title={t('lookbook:lookbook')} description={t('lookbook:theDarkBandOnThe')} />
      {isPending ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="space-y-6">
          <Looks looks={data.looks} />
          <Intro lookbook={data} />
        </div>
      )}
    </>
  );
}
