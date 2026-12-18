import { useTranslation } from 'react-i18next';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Stars } from '@/components/content/HomePreviews';
import { FILL_INS, fillIn, parseBody } from '@/features/pages/pageText';
import { cn } from '@/utils/cn';

/** Page text laid out like the website: paragraphs, bullets, notes and tables. */
export function PageBody({ text, settings, className }) {
  return (
    <div className={cn('space-y-3 text-sm leading-relaxed text-muted', className)}>
      {parseBody(fillIn(text, settings)).map((block, i) => {
        if (block.list) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {block.list.map((item, k) => (
                <li key={k}>{item}</li>
              ))}
            </ul>
          );
        }
        if (block.note) {
          return (
            <p key={i} className="border-l-2 border-gold bg-cream px-3 py-2 text-ink">
              {block.note}
            </p>
          );
        }
        if (block.table) {
          return (
            <div key={i} className="overflow-x-auto">
              <table className="w-full border border-line text-left text-xs">
                <thead className="bg-cream text-ink">
                  <tr>
                    {block.table.head.map((h, k) => (
                      <th key={k} className="px-3 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {block.table.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, k) => (
                        <td key={k} className="px-3 py-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <p key={i}>{block.p}</p>;
      })}
    </div>
  );
}

/** "Shipping *policy*"-style page heading, as the website shows it. */
export function PageHeading({ title, emphasis, intro, settings }) {
  const { t } = useTranslation('content');
  return (
    <div className="border-b border-line pb-4">
      <p className="font-serif text-3xl leading-tight font-light text-ink">
        {title || t('content:title')} {emphasis && <em className="text-gold-dark">{emphasis}</em>}
      </p>
      {intro && <p className="mt-2 text-sm text-muted">{fillIn(intro, settings)}</p>}
    </div>
  );
}

/** Heading with *stars* in gold italics. */
export const StarHeading = ({ text, className }) => (
  <p className={cn('font-serif leading-tight font-light text-ink', className)}>
    <Stars text={text} />
  </p>
);

/** The fill-ins and their values today; click one to copy it. */
export function FillInList({ settings }) {
  const { t } = useTranslation('content');
  const copy = (key) => {
    navigator.clipboard
      ?.writeText(`{${key}}`)
      .then(() => toast.success(t('content:copiedFillIn', { key: `{${key}}` })))
      .catch(() => toast.error(t('content:couldntCopyTypeItWith')));
  };
  return (
    <div>
      <p className="text-xs text-muted">{t('content:theseWordsFillThemselvesIn')}</p>
      <ul className="mt-3 divide-y divide-line border border-line text-xs">
        {FILL_INS.map((f) => (
          <li key={f.key}>
            <button
              type="button"
              onClick={() => copy(f.key)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-cream"
            >
              <code className="font-mono text-gold-dark">{`{${f.key}}`}</code>
              <span className="min-w-0 flex-1 truncate text-muted">
                {t(`content:fillIns.${f.key}`)}
              </span>
              <span className="font-medium text-ink">{settings ? f.value(settings) : '…'}</span>
              <Copy className="size-3.5 shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
