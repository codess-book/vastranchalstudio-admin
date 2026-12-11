import { useTranslation } from 'react-i18next';
import { useBlocker } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

/**
 * The bar pinned to the bottom of an editor: "Unsaved changes", Undo and
 * Save. Also asks before leaving the page with unsaved changes, except
 * when the page itself leaves on purpose: navigate(to, { state: { leave: true } })
 * (after deleting what was being edited).
 */
export function SaveBar({ dirty, saving, onUndo, label, isNew = false }) {
  const { t } = useTranslation();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !saving &&
      !nextLocation.state?.leave &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );

  return (
    <>
      <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-white/95 backdrop-blur sm:-mx-6 lg:-mx-10">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <p className="hidden text-sm text-muted sm:block" aria-live="polite">
            {dirty ? (
              <span className="inline-flex items-center gap-2 text-ink">
                <span className="size-2 rounded-full bg-gold" /> {t('saveBar.unsaved')}
              </span>
            ) : isNew ? (
              t('saveBar.nothingYet')
            ) : (
              t('saveBar.allSaved')
            )}
          </p>
          <div className="flex flex-1 justify-end gap-2 sm:flex-none">
            {dirty && !isNew && (
              <Button variant="ghost" onClick={onUndo} disabled={saving}>
                {t('saveBar.undo')}
              </Button>
            )}
            <Button
              type="submit"
              variant="gold"
              loading={saving}
              disabled={!isNew && !dirty}
              className="flex-1 sm:flex-none"
            >
              {label ?? t('actions.saveChanges')}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title={t('saveBar.leaveTitle')}
        description={t('saveBar.leaveText')}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => blocker.reset?.()}>
            {t('saveBar.stay')}
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={() => blocker.proceed?.()}>
            {t('saveBar.leave')}
          </Button>
        </div>
      </Modal>
    </>
  );
}
