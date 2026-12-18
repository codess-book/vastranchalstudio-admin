import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { FillInList, PageBody, PageHeading } from '@/components/content/PagePreviews';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/PageHeader';
import { SaveBar } from '@/components/ui/SaveBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { POLICY_PAGES, usePages, useSavePolicy } from '@/features/pages/pagesApi';
import { fillIn } from '@/features/pages/pageText';
import { useSettings } from '@/features/settings/settingsApi';
import { useDraft } from '@/lib/useDraft';

function PolicyForm({ slug, label, policy }) {
  const { t } = useTranslation('sitePages');
  const save = useSavePolicy();
  const settings = useSettings().data;
  const { draft, setDraft, errors, setErrors, dirty, undo, saved } = useDraft(policy);

  const set = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors({});
  };
  const setSection = (i, key, value) => {
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s, k) => (k === i ? { ...s, [key]: value } : s)),
    }));
    setErrors({});
  };
  const move = (i, by) =>
    setDraft((d) => {
      const list = [...d.sections];
      [list[i], list[i + by]] = [list[i + by], list[i]];
      return { ...d, sections: list };
    });

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      { slug, ...draft },
      {
        onSuccess: (clean) => {
          saved(clean);
          toast.success(t('sitePages:saved', { page: label }));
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
        to="/pages"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('sitePages:pages')}
      </Link>
      <h1 className="mb-1 font-serif text-3xl text-ink sm:text-4xl">{label}</h1>
      <p className="mb-6 text-sm text-muted">{t('sitePages:onYourWebsiteAtPages2', { slug })}</p>

      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0 space-y-6">
            <Card title={t('sitePages:topOfThePage')}>
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label={t('sitePages:title')}
                    value={draft.title}
                    onChange={(e) => set('title', e.target.value)}
                    error={errors.title}
                    maxLength={30}
                  />
                  <Input
                    label={t('sitePages:inGoldItalicsAfterIt')}
                    value={draft.emphasis}
                    onChange={(e) => set('emphasis', e.target.value)}
                    error={errors.emphasis}
                    maxLength={30}
                    placeholder={t('sitePages:eGPolicy')}
                  />
                </div>
                <Textarea
                  label={t('sitePages:openingLine')}
                  value={draft.intro}
                  onChange={(e) => set('intro', e.target.value)}
                  error={errors.intro}
                  maxLength={240}
                  count={draft.intro.length}
                  rows={2}
                />
              </div>
            </Card>

            {draft.sections.map((s, i) => (
              <Card
                key={s.id ?? i}
                title={`Part ${i + 1}`}
                action={
                  <span className="flex items-center">
                    <button
                      type="button"
                      aria-label={t('sitePages:moveUp', { n: i + 1 })}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                      className="p-1.5 text-muted hover:text-ink disabled:opacity-25"
                    >
                      <ArrowUp className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={t('sitePages:moveDown', { n: i + 1 })}
                      disabled={i === draft.sections.length - 1}
                      onClick={() => move(i, 1)}
                      className="p-1.5 text-muted hover:text-ink disabled:opacity-25"
                    >
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={t('sitePages:removePart', { n: i + 1 })}
                      disabled={draft.sections.length === 1}
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          sections: d.sections.filter((_, k) => k !== i),
                        }))
                      }
                      className="p-1.5 text-muted hover:text-danger disabled:opacity-25"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                }
              >
                <div className="space-y-4">
                  <Input
                    label={t('sitePages:heading')}
                    value={s.title}
                    onChange={(e) => setSection(i, 'title', e.target.value)}
                    error={errors[`${i}.title`]}
                    maxLength={80}
                  />
                  <Textarea
                    label={t('sitePages:text')}
                    value={s.text}
                    onChange={(e) => setSection(i, 'text', e.target.value)}
                    error={errors[`${i}.text`]}
                    rows={Math.min(
                      18,
                      Math.max(4, s.text.split('\n').length + Math.ceil(s.text.length / 80) + 1),
                    )}
                    count={s.text.length}
                    maxLength={3000}
                    hint={t('sitePages:layoutHint')}
                  />
                </div>
              </Card>
            ))}
            {errors.sections && <p className="text-xs text-danger">{errors.sections}</p>}
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setDraft((d) => ({ ...d, sections: [...d.sections, { title: '', text: '' }] }))
              }
            >
              <Plus className="size-4" /> {t('sitePages:addAPart')}
            </Button>
          </div>

          <aside className="space-y-6 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-8rem)] xl:self-start xl:overflow-y-auto">
            <Card
              title={t('sitePages:preview')}
              description={t('sitePages:withTodaysNumbersFromSettings')}
            >
              <PageHeading {...draft} settings={settings} />
              <div className="mt-4 space-y-5">
                {draft.sections.map((s, i) => (
                  <section key={s.id ?? i}>
                    <h3 className="mb-2 font-serif text-lg text-ink">
                      {s.title ? fillIn(s.title, settings) : t('sitePages:heading')}
                    </h3>
                    <PageBody text={s.text} settings={settings} />
                  </section>
                ))}
              </div>
            </Card>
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

export default function PolicyEditorPage() {
  const { t } = useTranslation('sitePages');
  const { slug } = useParams();
  const { data, isPending } = usePages();
  const page = POLICY_PAGES.find((p) => p.slug === slug);
  if (!page) {
    return (
      <div className="border border-line bg-white">
        <EmptyState
          title={t('sitePages:pageNotFound')}
          action={
            <Button as={Link} to="/pages" variant="outline">
              {t('sitePages:backToPages')}
            </Button>
          }
        />
      </div>
    );
  }
  if (isPending) return <Skeleton className="h-96" />;
  return (
    <PolicyForm
      key={slug}
      slug={slug}
      label={t(`sitePages:policy.${slug}.label`)}
      policy={data.policies[slug]}
    />
  );
}
