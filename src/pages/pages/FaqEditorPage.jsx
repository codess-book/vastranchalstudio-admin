import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { FillInList } from '@/components/content/PagePreviews';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { usePages, useSaveFaq } from '@/features/pages/pagesApi';
import { fillIn } from '@/features/pages/pageText';
import { useSettings } from '@/features/settings/settingsApi';
import { useDraft } from '@/lib/useDraft';

const swap = (list, i, by) => {
  const next = [...list];
  [next[i], next[i + by]] = [next[i + by], next[i]];
  return next;
};

function Arrows({ label, i, count, onMove, onRemove, removable = true }) {
  const btn = 'p-1.5 text-muted hover:text-ink disabled:opacity-25';
  return (
    <span className="flex shrink-0 items-center">
      <button
        type="button"
        aria-label={`Move ${label} up`}
        disabled={i === 0}
        onClick={() => onMove(-1)}
        className={btn}
      >
        <ArrowUp className="size-4" />
      </button>
      <button
        type="button"
        aria-label={`Move ${label} down`}
        disabled={i === count - 1}
        onClick={() => onMove(1)}
        className={btn}
      >
        <ArrowDown className="size-4" />
      </button>
      <button
        type="button"
        aria-label={`Remove ${label}`}
        disabled={!removable}
        onClick={onRemove}
        className="p-1.5 text-muted hover:text-danger disabled:opacity-25"
      >
        <Trash2 className="size-4" />
      </button>
    </span>
  );
}

function FaqForm({ faq }) {
  const { t } = useTranslation('sitePages');
  const save = useSaveFaq();
  const settings = useSettings().data;
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(faq);

  const update = (fn) => {
    setDraft(fn);
    setErrors({});
  };
  const setTopic = (i, patch) => update((d) => d.map((t, k) => (k === i ? { ...t, ...patch } : t)));
  const setItem = (i, k, patch) =>
    setTopic(i, {
      items: draft[i].items.map((item, j) => (j === k ? { ...item, ...patch } : item)),
    });

  const submit = (e) => {
    e.preventDefault();
    save.mutate(draft, {
      onSuccess: (clean) => {
        saved(clean);
        toast.success(t('sitePages:faqsSaved'));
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
        <ArrowLeft className="size-4" /> {t('sitePages:pages')}
      </Link>
      <h1 className="mb-1 font-serif text-3xl text-ink sm:text-4xl">{t('sitePages:faqs')}</h1>
      <p className="mb-6 text-sm text-muted">{t('sitePages:onYourWebsiteAtPages3')}</p>

      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            {draft.map((topic, i) => (
              <Card
                key={topic.id ?? `new-${i}`}
                title={topic.topic || `Topic ${i + 1}`}
                action={
                  <Arrows
                    label={`topic ${topic.topic || i + 1}`}
                    i={i}
                    count={draft.length}
                    removable={draft.length > 1}
                    onMove={(by) => update((d) => swap(d, i, by))}
                    onRemove={() => update((d) => d.filter((_, k) => k !== i))}
                  />
                }
              >
                <div className="space-y-5">
                  <Input
                    label={t('sitePages:topicName')}
                    value={topic.topic}
                    onChange={(e) => setTopic(i, { topic: e.target.value })}
                    error={errors[`${i}.topic`]}
                    maxLength={40}
                    placeholder={t('sitePages:eGShipping')}
                  />
                  <ol className="space-y-4">
                    {topic.items.map((item, k) => (
                      <li key={item.id ?? `new-${k}`} className="border-l-2 border-gold-light pl-4">
                        <div className="flex items-start gap-2">
                          <Input
                            label={`Question ${k + 1}`}
                            className="min-w-0 flex-1"
                            value={item.q}
                            onChange={(e) => setItem(i, k, { q: e.target.value })}
                            error={errors[`${i}.${k}.q`]}
                            maxLength={160}
                          />
                          <span className="mt-6">
                            <Arrows
                              label={`question ${k + 1}`}
                              i={k}
                              count={topic.items.length}
                              onMove={(by) => setTopic(i, { items: swap(topic.items, k, by) })}
                              onRemove={() =>
                                setTopic(i, { items: topic.items.filter((_, j) => j !== k) })
                              }
                            />
                          </span>
                        </div>
                        <Textarea
                          label={t('sitePages:answer')}
                          className="mt-3"
                          value={item.a}
                          onChange={(e) => setItem(i, k, { a: e.target.value })}
                          error={errors[`${i}.${k}.a`]}
                          rows={3}
                          maxLength={800}
                          count={item.a.length}
                          hint={
                            item.a.includes('{') && settings
                              ? t('sitePages:shoppersRead', { text: fillIn(item.a, settings) })
                              : undefined
                          }
                        />
                      </li>
                    ))}
                  </ol>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTopic(i, { items: [...topic.items, { q: '', a: '' }] })}
                  >
                    <Plus className="size-4" /> {t('sitePages:addAQuestion')}
                  </Button>
                </div>
              </Card>
            ))}
            <Button
              variant="outline"
              onClick={() => update((d) => [...d, { topic: '', items: [{ q: '', a: '' }] }])}
            >
              <Plus className="size-4" /> {t('sitePages:addATopic')}
            </Button>
          </div>
          <aside className="xl:sticky xl:top-24 xl:self-start">
            <Card title={t('sitePages:fillIns')}>
              <FillInList settings={settings} />
            </Card>
          </aside>
        </div>
        <SaveBar dirty={dirty} saving={save.isPending} onUndo={undo} />
      </form>
    </>
  );
}

export default function FaqEditorPage() {
  const { data, isPending } = usePages();
  if (isPending) return <Skeleton className="h-96" />;
  return <FaqForm faq={data.faq} />;
}
