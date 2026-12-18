import { useTranslation } from 'react-i18next';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { LinkPicker } from '@/components/content/LinkPicker';
import { LookPreview } from '@/components/content/LookbookPreviews';
import { ImageField } from '@/components/media/ImageField';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  isArch,
  MIN_LOOKS,
  useDeleteLook,
  useLookbook,
  useSaveLook,
} from '@/features/lookbook/lookbookApi';

const BLANK = { title: '', label: '', to: '', image: null };
const formOf = ({ title, label, to, image }) => ({ title, label, to, image });

function LookForm({ look, index, count }) {
  const { t } = useTranslation('lookbook');
  const navigate = useNavigate();
  const save = useSaveLook();
  const remove = useDeleteLook();
  const isNew = !look.id;
  const [base, setBase] = useState(() => formOf(look));
  const [form, setForm] = useState(base);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  const arch = isArch(index);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: null }));
  };

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { ...form, id: look.id ?? null },
      {
        onSuccess: ({ id }) => {
          setBase(form);
          toast.success(isNew ? t('lookbook:lookAdded') : t('lookbook:lookSaved'));
          if (isNew) navigate(`/lookbook/looks/${id}`, { replace: true });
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
        to="/lookbook"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('lookbook:lookbook')}
      </Link>
      <h1 className="mb-6 font-serif text-3xl text-ink sm:text-4xl">
        {isNew ? t('lookbook:addALook') : t('lookbook:lookNumber', { n: index + 1 })}
      </h1>

      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Card title={t('lookbook:photo')}>
              <ImageField
                purpose="lookbook"
                label={t('lookbook:photoOfTheLook')}
                value={form.image}
                onChange={(v) => set('image', v)}
                error={errors.image}
                where={`${t('lookbook:whereLook', { n: index + 1 })} ${
                  arch ? t('lookbook:thisPlaceHasARounded') : t('lookbook:thisPlaceIsAPlain')
                }`}
                size={t('common:uploadSizes.portrait1600')}
                rules={{ ratio: 3 / 4.2, minWidth: 900 }}
              />
            </Card>

            <Card title={t('lookbook:wordsAndLink')}>
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label={t('lookbook:nameOfTheLook')}
                    value={form.title}
                    onChange={(e) => set('title', e.target.value)}
                    maxLength={24}
                    error={errors.title}
                    placeholder={t('lookbook:eGBlushBridal')}
                  />
                  <Input
                    label={t('lookbook:smallLineAboveOptional')}
                    value={form.label}
                    onChange={(e) => set('label', e.target.value)}
                    maxLength={24}
                    error={errors.label}
                    placeholder={t('lookbook:eGLehengas')}
                  />
                </div>
                <LinkPicker
                  label={t('lookbook:opens')}
                  value={form.to}
                  onChange={(to) => set('to', to)}
                  error={errors.to}
                />
              </div>
            </Card>

            {!isNew && (
              <Card title={t('lookbook:deleteLook')}>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-danger"
                  disabled={count <= MIN_LOOKS}
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 className="size-4" /> {t('lookbook:deleteThisLook')}
                </Button>
                {count <= MIN_LOOKS && (
                  <p className="mt-2 text-xs text-muted">
                    {t('lookbook:theLookbookNeedsAtLeast', { min: MIN_LOOKS })}
                  </p>
                )}
              </Card>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card title={t('lookbook:preview')} description={t('lookbook:howItLooksOnThe')}>
              <LookPreview look={form} index={index} className="mx-auto w-full max-w-64" />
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
          label={isNew ? t('lookbook:addLook') : t('lookbook:saveChanges')}
        />
      </form>

      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title={t('lookbook:deleteThisLook2')}
        description={t('lookbook:itDisappearsFromTheLookbook')}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            {t('lookbook:keepIt')}
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(look.id, {
                onSuccess: () => {
                  toast.success(t('lookbook:lookDeleted'));
                  navigate('/lookbook', { replace: true, state: { leave: true } });
                },
                onError: (e) => {
                  setConfirm(false);
                  toast.error(e.message);
                },
              })
            }
          >
            {t('lookbook:delete')}
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function LookEditorPage() {
  const { t } = useTranslation('lookbook');
  const { id } = useParams();
  const { data, isPending } = useLookbook();
  if (isPending) return <Skeleton className="h-96" />;
  const count = data.looks.length;
  if (!id) return <LookForm look={BLANK} index={count} count={count} />;
  const index = data.looks.findIndex((l) => l.id === id);
  if (index < 0) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title={t('lookbook:lookNotFound')}
          description={t('lookbook:itMayHaveBeenDeleted')}
          action={
            <Button as={Link} to="/lookbook" variant="outline">
              {t('lookbook:backToTheLookbook')}
            </Button>
          }
        />
      </div>
    );
  }
  return <LookForm key={id} look={data.looks[index]} index={index} count={count} />;
}
