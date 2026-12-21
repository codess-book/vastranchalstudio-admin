import { z } from '@/lib/zod';
import { findCategory } from '@/config/catalog';
import { errorCode } from '@/i18n';

/** Messages are error codes (errors.json); the form shows them in the admin language. */
const money = (required) =>
  z
    .number({ error: required })
    .int('PRICE_WHOLE')
    .min(1, 'PRICE_MIN')
    .max(1_000_000, 'PRICE_TOO_HIGH');

const tooLong = (max) => errorCode('TEXT_TOO_LONG', { max });

/** Product form rules. The backend checks the same rules again on save. */
export const productSchema = z
  .object({
    name: z.string().trim().min(3, 'PRODUCT_NAME_SHORT').max(120, tooLong(120)),
    slug: z
      .string()
      .trim()
      .max(80, tooLong(80))
      .regex(/^[a-z0-9-]*$/, 'SLUG_FORMAT'),
    category: z
      .string({ error: 'CATEGORY_REQUIRED' })
      .min(1, 'CATEGORY_REQUIRED')
      .refine((id) => Boolean(findCategory(id)), 'CATEGORY_REMOVED'),
    status: z.enum(['active', 'draft', 'hidden']),
    images: z
      .array(
        z.object({
          url: z.string(),
          publicId: z.string().optional(),
          alt: z.string(),
          width: z.number().optional(),
          height: z.number().optional(),
        }),
      )
      .max(6, errorCode('PHOTOS_MAX', { max: 6 })),
    price: money('SELLING_PRICE_REQUIRED'),
    mrp: money('MRP_REQUIRED'),
    sizes: z
      .array(
        z.object({
          size: z.string().trim().min(1, 'SIZE_NAME_REQUIRED').max(20, tooLong(20)),
          stock: z
            .number({ error: 'STOCK_REQUIRED' })
            .int('STOCK_WHOLE')
            .min(0, 'STOCK_NEGATIVE')
            .max(9999, 'NUMBER_TOO_HIGH'),
        }),
      )
      .min(1, 'SIZES_REQUIRED'),
    colors: z.array(z.string()),
    badge: z.string(),
    bestseller: z.boolean(),
    description: z.string().trim().max(2000, tooLong(2000)),
    specs: z.array(
      z.object({
        label: z.string().trim().min(1, 'SPEC_LABEL_REQUIRED').max(40, tooLong(40)),
        value: z.string().trim().min(1, 'SPEC_VALUE_REQUIRED').max(200, tooLong(200)),
      }),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.mrp < data.price) {
      ctx.addIssue({ code: 'custom', path: ['mrp'], message: 'MRP_BELOW_PRICE' });
    }
    const seen = new Set();
    data.sizes.forEach((s, i) => {
      const key = s.size.trim().toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({ code: 'custom', path: ['sizes', i, 'size'], message: 'SIZE_TWICE' });
      }
      seen.add(key);
    });
    // A product can be saved as a draft half-done, but not go live half-done.
    if (data.status === 'active') {
      if (data.images.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['images'], message: 'LIVE_NEEDS_PHOTO' });
      }
      if (data.description.length < 20) {
        ctx.addIssue({ code: 'custom', path: ['description'], message: 'LIVE_NEEDS_DESCRIPTION' });
      }
    }
  });

export const emptyProduct = {
  name: '',
  slug: '',
  category: '',
  status: 'draft',
  images: [],
  price: Number.NaN,
  mrp: Number.NaN,
  sizes: [],
  colors: [],
  badge: '',
  bestseller: false,
  description: '',
  specs: [],
};
