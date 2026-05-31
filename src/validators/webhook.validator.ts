import { z } from 'zod';

const SUPPORTED_EVENTS = [
  'resource.created',
  'resource.updated',
  'resource.deleted',
] as const;

export const RegisterWebhookSchema = z.object({
  endpoint: z
    .string()
    .url('Must be a valid URL')
    .refine((u) => u.startsWith('https://'), 'Endpoint must use HTTPS'),
  events: z.array(z.enum(SUPPORTED_EVENTS)).min(1, 'At least one event required'),
  description: z.string().max(255).optional(),
});

export type RegisterWebhookInput = z.infer<typeof RegisterWebhookSchema>;
