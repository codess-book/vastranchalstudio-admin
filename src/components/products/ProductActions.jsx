import * as Menu from '@radix-ui/react-dropdown-menu';
import { Copy, ExternalLink, Eye, EyeOff, MoreHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import {
  storefrontLink,
  useDeleteProduct,
  useDuplicateProduct,
  useSetProductStatus,
} from '@/features/products/productsApi';
import { cn } from '@/utils/cn';

const item =
  'flex h-10 cursor-pointer items-center gap-3 px-3 text-sm text-ink outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-cream';

/** The "…" menu on a product: view, show/hide, duplicate, delete. */
export function ProductActions({ product, afterDelete, className }) {
  const { t } = useTranslation('products');
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const setStatus = useSetProductStatus();
  const duplicate = useDuplicateProduct();
  const remove = useDeleteProduct();
  const live = product.status === 'active';

  const toggleLive = () =>
    setStatus.mutate(
      { id: product.id, status: live ? 'hidden' : 'active' },
      {
        onSuccess: () =>
          toast.success(
            live
              ? t('actions.hidden', { name: product.name })
              : t('actions.live', { name: product.name }),
          ),
      },
    );

  const onDuplicate = () =>
    duplicate.mutate(product.id, {
      onSuccess: (copy) => {
        toast.success(t('actions.duplicated'));
        navigate(`/products/${copy.id}`);
      },
    });

  const onDelete = () =>
    remove.mutate(product.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(t('actions.deleted', { name: product.name }));
        afterDelete?.();
      },
      onError: (error) => {
        setConfirmOpen(false);
        toast.error(error.message, {
          action:
            error.status === 409 && product.status !== 'hidden'
              ? {
                  label: t('actions.hideIt'),
                  onClick: () => setStatus.mutate({ id: product.id, status: 'hidden' }),
                }
              : undefined,
        });
      },
    });

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          aria-label={t('actions.more', { name: product.name })}
          className={cn(
            'grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-cream-dark hover:text-ink data-[state=open]:bg-cream-dark',
            className,
          )}
        >
          <MoreHorizontal className="size-5" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-56 border border-line bg-white py-1.5 shadow-lift data-[state=open]:animate-fade-in"
          >
            <Menu.Item className={item} disabled={!live} asChild>
              <a
                href={live ? storefrontLink(product.slug) : undefined}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="size-4 text-muted" />
                {live ? t('actions.view') : t('actions.notLive')}
              </a>
            </Menu.Item>
            <Menu.Item className={item} onSelect={toggleLive}>
              {live ? (
                <EyeOff className="size-4 text-muted" />
              ) : (
                <Eye className="size-4 text-muted" />
              )}
              {live ? t('actions.hide') : t('actions.makeLive')}
            </Menu.Item>
            <Menu.Item className={item} onSelect={onDuplicate}>
              <Copy className="size-4 text-muted" />
              {t('actions.duplicate')}
            </Menu.Item>
            <Menu.Separator className="my-1.5 h-px bg-line" />
            <Menu.Item className={cn(item, 'text-danger')} onSelect={() => setConfirmOpen(true)}>
              <Trash2 className="size-4" />
              {t('common:actions.delete')}
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>

      <Modal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('actions.deleteTitle')}
        description={t('actions.deleteHelp', { name: product.name })}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            {t('actions.keep')}
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={onDelete}
          >
            {t('common:actions.delete')}
          </Button>
        </div>
      </Modal>
    </>
  );
}
