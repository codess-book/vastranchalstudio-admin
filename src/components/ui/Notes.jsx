import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/PageHeader';
import { Textarea } from '@/components/ui/Textarea';
import { timeAgo } from '@/utils/format';

/**
 * Team-only notes on an order or a customer: the list, then a box to add one.
 * onAdd(text, { onSuccess }) runs the save; the box clears when it succeeds.
 */
export function Notes({ notes = [], onAdd, pending, description }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  return (
    <Card title={t('notes.title')} description={description}>
      {notes.length > 0 && (
        <ul className="mb-4 space-y-3">
          {notes.map((note) => (
            <li key={note.at} className="border-l-2 border-gold-light pl-3">
              <p className="text-sm whitespace-pre-line text-ink">{note.text}</p>
              <p className="text-xs text-muted">
                {note.by} · {timeAgo(note.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          onAdd(text, { onSuccess: () => setText('') });
        }}
        className="space-y-2"
      >
        <Textarea
          aria-label={t('notes.new')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('notes.placeholder')}
          rows={2}
          className="[&_textarea]:min-h-20"
        />
        <Button type="submit" size="sm" variant="outline" loading={pending} disabled={!text.trim()}>
          {t('notes.add')}
        </Button>
      </form>
    </Card>
  );
}
