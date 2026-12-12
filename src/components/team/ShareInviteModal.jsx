import { Check, Copy, MessageCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

/**
 * Shows an invite link so the owner can send it on WhatsApp or any chat,
 * for someone who rarely checks email. `fresh`: the link was just made to
 * share, so the emailed one stopped working.
 */
export function ShareInviteModal({ member, link, fresh = false, onClose }) {
  const { t } = useTranslation('team');
  const [copied, setCopied] = useState(false);
  const field = useRef(null);
  const name = member.name.split(' ')[0];
  const message = t('share.message', { name, link });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Older browsers: select it so a long-press or Ctrl+C copies it.
      field.current?.select();
      document.execCommand?.('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('share.title', { name })}
      description={
        fresh ? t('share.freshText', { name }) : t('share.sentText', { email: member.email })
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-medium tracking-wide text-muted uppercase">
            {t('share.linkLabel')}
          </span>
          <input
            ref={field}
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
            className="mt-1.5 h-11 w-full border border-line bg-cream/50 px-3 text-sm text-ink outline-none focus:border-gold"
          />
          <span className="mt-1.5 block text-xs text-muted">{t('share.expires')}</span>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="outline" onClick={copy}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? t('share.copied') : t('share.copy')}
          </Button>
          <Button
            as="a"
            variant="gold"
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle className="size-4" /> {t('share.whatsapp')}
          </Button>
        </div>

        <p className="border-l-2 border-gold bg-cream/60 px-3 py-2 text-xs leading-relaxed text-ink">
          {t('share.warning', { name })}
        </p>

        <div className="flex justify-end pt-1">
          <Button variant="ghost" onClick={onClose}>
            {t('share.done')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
