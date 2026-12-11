import * as Menu from '@radix-ui/react-dropdown-menu';
import { Copy, ExternalLink, Eye, EyeOff, MoreHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';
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
            live ? `“${product.name}” is hidden from the website` : `“${product.name}” is live`,
          ),
      },
    );

  const onDuplicate = () =>
    duplicate.mutate(product.id, {
      onSuccess: (copy) => {
        toast.success('Copy made as a draft. Change what’s different, then make it live.');
        navigate(`/products/${copy.id}`);
      },
    });

  const onDelete = () =>
    remove.mutate(product.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(`“${product.name}” deleted`);
        afterDelete?.();
      },
      onError: (error) => {
        setConfirmOpen(false);
        toast.error(error.message, {
          action:
            error.status === 409 && product.status !== 'hidden'
              ? {
                  label: 'Hide it',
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
          aria-label={`More actions for ${product.name}`}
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
                {live ? 'See it on the website' : 'Not on the website yet'}
              </a>
            </Menu.Item>
            <Menu.Item className={item} onSelect={toggleLive}>
              {live ? (
                <EyeOff className="size-4 text-muted" />
              ) : (
                <Eye className="size-4 text-muted" />
              )}
              {live ? 'Hide from website' : 'Make it live'}
            </Menu.Item>
            <Menu.Item className={item} onSelect={onDuplicate}>
              <Copy className="size-4 text-muted" />
              Duplicate (for a new colour)
            </Menu.Item>
            <Menu.Separator className="my-1.5 h-px bg-line" />
            <Menu.Item className={cn(item, 'text-danger')} onSelect={() => setConfirmOpen(true)}>
              <Trash2 className="size-4" />
              Delete
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>

      <Modal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this product?"
        description={`“${product.name}” and its photos will be removed for good. If it was ever ordered, hide it instead so old orders and invoices stay correct.`}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Keep it
          </Button>
          <Button
            className="bg-danger hover:bg-danger/90"
            loading={remove.isPending}
            onClick={onDelete}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}
