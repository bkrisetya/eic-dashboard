import { z } from "zod";

// Search, filters, tab and sort live in the URL so a view can be shared during review.

export const lookupSearchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  status: z.string().optional(),
});

export const codesSearchSchema = lookupSearchSchema.extend({
  tab: z.string().optional(),
  code: z.string().optional(),
  sort: z.string().optional(),
  dir: z.string().optional(),
  nolan: z.string().optional(),
  kind: z.string().optional(),
});

/** The review switches (?links=0|1, ?register=0|1), kept on every page. Read them with useConfig. */
export const switchSearchSchema = z.object({
  links: z.unknown().optional(),
  register: z.unknown().optional(),
});

export type LookupSearch = z.infer<typeof lookupSearchSchema>;
export type CodesSearch = z.infer<typeof codesSearchSchema>;

/** Drops empty values so they do not appear in the URL. */
export function prune<T extends Record<string, unknown>>(search: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(search)) if (value !== undefined && value !== "") out[key] = value;
  return out as T;
}
