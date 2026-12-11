import { useBlocker } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

/**
 * The bar pinned to the bottom of an editor: "Unsaved changes", Undo and
 * Save. Also asks before leaving the page with unsaved changes, except
 * when the page itself leaves on purpose: navigate(to, { state: { leave: true } })
 * (after deleting what was being edited).
 */
export function SaveBar({ dirty, saving, onUndo, label = 'Save changes', isNew = false }) {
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
                <span className="size-2 rounded-full bg-gold" /> Unsaved changes
              </span>
            ) : isNew ? (
              'Nothing saved yet'
            ) : (
              'All changes saved'
            )}
          </p>
          <div className="flex flex-1 justify-end gap-2 sm:flex-none">
            {dirty && !isNew && (
              <Button variant="ghost" onClick={onUndo} disabled={saving}>
                Undo changes
              </Button>
            )}
            <Button
              type="submit"
              variant="gold"
              loading={saving}
              disabled={!isNew && !dirty}
              className="flex-1 sm:flex-none"
            >
              {label}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Leave without saving?"
        description="Your changes will be lost."
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => blocker.reset?.()}>
            Stay and save
          </Button>
          <Button className="bg-danger hover:bg-danger/90" onClick={() => blocker.proceed?.()}>
            Leave
          </Button>
        </div>
      </Modal>
    </>
  );
}
