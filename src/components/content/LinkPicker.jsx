import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useCategories } from '@/features/categories/categoriesApi';
import { useProductOptions } from '@/features/products/productsApi';

const SHOP = [
  ['/collections/new-arrivals', 'New arrivals'],
  ['/collections/bestsellers', 'Bestsellers'],
  ['/collections/sale', 'Sale'],
  ['/collections/ethnic', 'All ethnic wear'],
  ['/collections/western', 'All western wear'],
  ['/collections/all', 'Everything'],
];

const PAGES = [
  ['/pages/about', 'About us'],
  ['/pages/contact', 'Contact us'],
  ['/pages/faq', 'FAQs'],
  ['/pages/returns', 'Returns & exchange'],
  ['/pages/shipping', 'Shipping policy'],
];

const CUSTOM = '__custom';

/**
 * "Where does this go?" as a list of real places on the website, so nobody
 * types addresses. "Another address…" allows anything else.
 * value: a path like "/collections/sarees" (or an https:// link).
 */
export function LinkPicker({ label = 'Button goes to', value, onChange, error, hint }) {
  const { data: categories } = useCategories();
  const { data: products } = useProductOptions();

  const known = new Set([
    ...SHOP.map(([to]) => to),
    ...PAGES.map(([to]) => to),
    ...(categories ?? []).map((c) => `/collections/${c.id}`),
    ...(products ?? []).map((p) => `/products/${p.slug}`),
  ]);
  // Until the lists load, don't treat a real link as a custom one.
  const loaded = Boolean(categories && products);
  const [custom, setCustom] = useState(false);
  const isCustom = custom || (loaded && Boolean(value) && !known.has(value));

  return (
    <div className="space-y-2">
      <Select
        label={label}
        value={isCustom ? CUSTOM : (value ?? '')}
        onChange={(e) => {
          if (e.target.value === CUSTOM) {
            setCustom(true);
            onChange('');
          } else {
            setCustom(false);
            onChange(e.target.value);
          }
        }}
        error={isCustom ? undefined : error}
        hint={isCustom ? undefined : hint}
      >
        <option value="">Choose a page…</option>
        <optgroup label="Shop">
          {SHOP.map(([to, name]) => (
            <option key={to} value={to}>
              {name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Categories">
          {(categories ?? [])
            .filter((c) => c.visible)
            .map((c) => (
              <option key={c.id} value={`/collections/${c.id}`}>
                {c.label}
              </option>
            ))}
        </optgroup>
        <optgroup label="A product">
          {(products ?? []).map((p) => (
            <option key={p.id} value={`/products/${p.slug}`}>
              {p.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Pages">
          {PAGES.map(([to, name]) => (
            <option key={to} value={to}>
              {name}
            </option>
          ))}
        </optgroup>
        <option value={CUSTOM}>Another address…</option>
      </Select>
      {isCustom && (
        <Input
          aria-label="Address"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="/collections/sarees?colour=red"
          error={error}
          hint="Copy it from your website’s address bar, starting from the / after the website name."
        />
      )}
    </div>
  );
}
