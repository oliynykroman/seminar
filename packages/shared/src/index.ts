import { z } from 'zod';

export const healthResponseSchema = z.object({ status: z.literal('ok') });
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const categorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  slug: z.string(),
});
export const cheatsheetSummarySchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  summary: z.string(),
  categoryId: z.number().int().positive(),
  categoryName: z.string(),
  categorySlug: z.string(),
  updatedAt: z.iso.datetime(),
});
export const cheatsheetSchema = cheatsheetSummarySchema.extend({ content: z.string() });
export const categoriesResponseSchema = z.object({ categories: z.array(categorySchema) });
export const cheatsheetsResponseSchema = z.object({ cheatsheets: z.array(cheatsheetSummarySchema) });
export const cheatsheetResponseSchema = z.object({ cheatsheet: cheatsheetSchema });
export type Category = z.infer<typeof categorySchema>;
export type CheatsheetSummary = z.infer<typeof cheatsheetSummarySchema>;
export type Cheatsheet = z.infer<typeof cheatsheetSchema>;
