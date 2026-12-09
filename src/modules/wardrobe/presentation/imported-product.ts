import { z } from "zod";

/** What the "Ajouter à Wardrobe" bookmarklet sends in the URL fragment. */
const text = (max: number) =>
  z
    .string()
    .transform((value) => value.replace(/\s+/g, " ").trim().slice(0, max))
    .optional()
    .catch(undefined);

const importedProductSchema = z.object({
  name: text(120),
  brand: text(80),
  color: text(40),
  material: text(200),
  description: text(1000),
  priceCents: z
    .number()
    .int()
    .min(0)
    .max(100000000)
    .optional()
    .catch(undefined),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .optional()
    .catch(undefined),
  sourceUrl: z
    .url()
    .max(2048)
    .refine((value) => /^https?:\/\//i.test(value))
    .optional()
    .catch(undefined),
  photos: z
    .array(
      z.object({
        url: z
          .url()
          .max(2048)
          .refine((value) => /^https?:\/\//i.test(value)),
        plain: z.boolean().optional(),
      }),
    )
    .max(10)
    .catch([]),
});

export type ImportedProduct = z.infer<typeof importedProductSchema>;

export const IMPORT_FRAGMENT = "#import=";

export function readImportedProduct(hash: string): ImportedProduct | null {
  if (!hash.startsWith(IMPORT_FRAGMENT)) return null;
  try {
    const raw: unknown = JSON.parse(
      decodeURIComponent(hash.slice(IMPORT_FRAGMENT.length)),
    );
    const result = importedProductSchema.safeParse(raw);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
