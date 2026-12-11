import { z } from 'zod';
import { findCategory } from '@/config/catalog';

const money = (what) =>
  z
    .number({ error: `Enter the ${what}` })
    .int(`Use whole rupees for the ${what}`)
    .min(1, `The ${what} must be at least ₹1`)
    .max(1_000_000, `That ${what} looks too high`);

/** Product form rules. The backend checks the same rules again on save. */
export const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Give the product a name (at least 3 letters)')
      .max(120, 'Keep the name under 120 letters'),
    slug: z
      .string()
      .trim()
      .max(80, 'Keep the web address under 80 letters')
      .regex(/^[a-z0-9-]*$/, 'Use only small letters, numbers and dashes'),
    category: z
      .string({ error: 'Choose a category' })
      .min(1, 'Choose a category')
      .refine((id) => Boolean(findCategory(id)), 'That category was removed. Choose another.'),
    status: z.enum(['active', 'draft', 'hidden']),
    images: z
      .array(
        z.object({
          url: z.string(),
          alt: z.string(),
          width: z.number().optional(),
          height: z.number().optional(),
        }),
      )
      .max(6, 'Up to 6 photos'),
    price: money('selling price'),
    mrp: money('MRP'),
    sizes: z
      .array(
        z.object({
          size: z.string().trim().min(1, 'Name the size').max(20, 'Too long'),
          stock: z
            .number({ error: 'Enter a number (0 if none)' })
            .int('Whole pieces only')
            .min(0, 'Can’t be below 0')
            .max(9999, 'That looks too high'),
        }),
      )
      .min(1, 'Add at least one size'),
    colors: z.array(z.string()),
    badge: z.string(),
    bestseller: z.boolean(),
    description: z.string().trim().max(2000, 'Keep it under 2000 letters'),
    specs: z.array(
      z.object({
        label: z.string().trim().min(1, 'Name this detail').max(40, 'Too long'),
        value: z.string().trim().min(1, 'Fill this in or remove the row').max(200, 'Too long'),
      }),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.mrp < data.price) {
      ctx.addIssue({
        code: 'custom',
        path: ['mrp'],
        message: 'MRP can’t be lower than the selling price',
      });
    }
    const seen = new Set();
    data.sizes.forEach((s, i) => {
      const key = s.size.trim().toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['sizes', i, 'size'],
          message: 'This size is listed twice',
        });
      }
      seen.add(key);
    });
    // A product can be saved as a draft half-done, but not go live half-done.
    if (data.status === 'active') {
      if (data.images.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['images'],
          message: 'Add at least one photo before making it live, or save it as a draft',
        });
      }
      if (data.description.length < 20) {
        ctx.addIssue({
          code: 'custom',
          path: ['description'],
          message: 'Write a short description (20+ letters) before making it live',
        });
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
