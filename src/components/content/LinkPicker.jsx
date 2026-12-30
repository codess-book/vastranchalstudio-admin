import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useCategories } from '@/features/categories/categoriesApi';
import { useProductOptions } from '@/features/products/productsApi';

/** Places on the website; words in content:places.<key>. */
const SHOP = [
  ['/collections/new-arrivals', 'newArrivals'],
  ['/collections/bestsellers', 'bestsellers'],
  ['/collections/sale', 'sale'],
  ['/collections/ethnic', 'ethnic'],
  ['/collections/western', 'western'],
  ['/collections/bags', 'bags'],
  ['/collections/all', 'all'],
];

const PAGES = [
  ['/pages/about', 'about'],
  ['/pages/contact', 'contact'],
  ['/pages/faq', 'faq'],
  ['/pages/returns', 'returns'],
  ['/pages/shipping', 'shipping'],
];

const CUSTOM = '__custom';

/**
 * "Where does this go?" as a list of real places on the website, so nobody
 * types addresses. "Another address…" allows anything else.
 * value: a path like "/collections/sarees" (or an https:// link).
 */
export function LinkPicker({ label, value, onChange, error, hint }) {
  const { t } = useTranslation('content');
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
        label={label ?? t('content:buttonGoesTo')}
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
        <option value="">{t('content:chooseAPage')}</option>
        <optgroup label={t('content:shop')}>
          {SHOP.map(([to, name]) => (
            <option key={to} value={to}>
              {t(`content:places.${name}`)}
            </option>
          ))}
        </optgroup>
        <optgroup label={t('content:categories')}>
          {(categories ?? [])
            .filter((c) => c.visible)
            .map((c) => (
              <option key={c.id} value={`/collections/${c.id}`}>
                {c.label}
              </option>
            ))}
        </optgroup>
        <optgroup label={t('content:aProduct')}>
          {(products ?? []).map((p) => (
            <option key={p.id} value={`/products/${p.slug}`}>
              {p.name}
            </option>
          ))}
        </optgroup>
        <optgroup label={t('content:pages')}>
          {PAGES.map(([to, name]) => (
            <option key={to} value={to}>
              {t(`content:places.${name}`)}
            </option>
          ))}
        </optgroup>
        <option value={CUSTOM}>{t('content:anotherAddress')}</option>
      </Select>
      {isCustom && (
        <Input
          aria-label={t('content:address')}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="/collections/sarees?colour=red"
          error={error}
          hint={t('content:copyItFromYourWebsites')}
        />
      )}
    </div>
  );
}
