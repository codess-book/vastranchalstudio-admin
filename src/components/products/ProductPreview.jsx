import { Check, Heart, Minus } from 'lucide-react';
import { useState } from 'react';
import { StoredImage } from '@/components/media/StoredImage';
import {
  findCategory,
  COLORS,
  discountPercent,
  NEW_WITHIN_DAYS,
  SALE_MIN_OFF,
} from '@/config/catalog';
import { formatPrice } from '@/utils/format';
import { cn } from '@/utils/cn';

/**
 * The product card exactly as shoppers see it in the shop grid
 * (storefront src/components/product/ProductCard.jsx). Pointing at it
 * shows the second photo, like on the website.
 */
export function ProductCardPreview({ product }) {
  const [hover, setHover] = useState(false);
  const [front, back] = product.images;
  const off = discountPercent(product.price, product.mrp);
  const category = findCategory(product.category)?.label;

  return (
    <article
      className="mx-auto w-full max-w-60"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-cream-dark">
        {front ? (
          <StoredImage
            src={(hover && back ? back : front).url}
            alt=""
            className="absolute inset-0 size-full object-cover transition-opacity duration-500"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-6 text-center text-xs text-muted">
            Your main photo shows here
          </span>
        )}
        {product.badge && (
          <span
            className={cn(
              'absolute top-3 left-3 px-2 py-1 text-[0.6875rem] leading-none font-semibold tracking-[0.12em] text-white uppercase',
              product.badge === 'Sale' ? 'bg-gold' : 'bg-primary',
            )}
          >
            {product.badge}
          </span>
        )}
        <span className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-white/90 text-ink shadow-soft">
          <Heart className="size-4" />
        </span>
      </div>
      <div className="flex flex-col gap-1 pt-3">
        {category && (
          <p className="text-[0.6875rem] tracking-[0.14em] text-muted uppercase">{category}</p>
        )}
        <p className="line-clamp-1 text-sm text-ink">{product.name || 'Product name'}</p>
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold text-ink">
            {Number.isFinite(product.price) ? formatPrice(product.price) : '₹—'}
          </span>
          {off > 0 && (
            <>
              <s className="text-xs text-muted">{formatPrice(product.mrp)}</s>
              <span className="text-xs font-medium text-rose">{off}% off</span>
            </>
          )}
        </p>
        {product.colors.length > 1 && (
          <ul className="mt-1 flex gap-1.5" aria-label="Colours">
            {product.colors.map((name) => (
              <li
                key={name}
                title={name}
                className="size-3 rounded-full ring-1 ring-black/10"
                style={{ backgroundColor: COLORS[name] }}
              />
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

/** Every place on the website this product appears, given its current settings. */
export function WhereItShows({ product, createdAt }) {
  const [now] = useState(() => Date.now());
  const live = product.status === 'active';
  const category = findCategory(product.category);
  const off = discountPercent(product.price, product.mrp);
  // A product not saved yet counts as brand new.
  const ageDays = createdAt ? (now - createdAt) / 86_400_000 : 0;
  const isNew = ageDays < NEW_WITHIN_DAYS;
  const newLeft = Math.max(1, Math.ceil(NEW_WITHIN_DAYS - ageDays));

  const places = [
    {
      on: Boolean(category),
      text: category ? `${category.label} page, and ${category.group} wear` : 'Its category page',
      why: category ? null : 'Choose a category',
    },
    { on: true, text: 'All products, and search results' },
    {
      on: isNew,
      text: 'Home page → New arrivals',
      why: isNew
        ? `For ${newLeft} more ${newLeft === 1 ? 'day' : 'days'} (new for ${NEW_WITHIN_DAYS} days after adding)`
        : `Only for the first ${NEW_WITHIN_DAYS} days after adding`,
    },
    {
      on: product.bestseller,
      text: 'Best sellers page',
      why: product.bestseller ? null : 'Tick “Show in Best sellers” to add it',
    },
    {
      on: off >= SALE_MIN_OFF,
      text: 'Sale page',
      why:
        off >= SALE_MIN_OFF
          ? `${off}% off`
          : `Needs at least ${SALE_MIN_OFF}% off MRP${off ? ` (now ${off}%)` : ''}`,
    },
  ];

  if (!live) {
    return (
      <p className="text-sm text-muted">
        {product.status === 'draft'
          ? 'It’s a draft, so it isn’t on the website yet. Set it to Live when it’s ready.'
          : 'It’s hidden, so shoppers can’t find it anywhere. Set it to Live to bring it back.'}
      </p>
    );
  }

  return (
    <ul className="space-y-2.5">
      {places.map((place) => (
        <li key={place.text} className="flex gap-2.5 text-sm">
          <span
            className={cn(
              'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full',
              place.on ? 'bg-success/10 text-success' : 'bg-cream-dark text-muted',
            )}
          >
            {place.on ? (
              <Check className="size-3" strokeWidth={3} />
            ) : (
              <Minus className="size-3" strokeWidth={3} />
            )}
            <span className="sr-only">{place.on ? 'Shows here' : 'Not here'}</span>
          </span>
          <span className="min-w-0">
            <span className={place.on ? 'text-ink' : 'text-muted'}>{place.text}</span>
            {place.why && <span className="block text-xs text-muted">{place.why}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
