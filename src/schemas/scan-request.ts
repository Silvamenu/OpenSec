import { z } from 'zod';

export const scanRequestSchema = z.object({
  domain: z.string().min(3).max(253),
});

export type ScanRequest = z.infer<typeof scanRequestSchema>;
