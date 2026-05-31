import { insertWebhook, findWebhooks, deactivateWebhook } from '../models/webhook.model';
import { AppError } from '../middleware/errorHandler';
import { RegisterWebhookInput } from '../validators/webhook.validator';

export async function registerWebhook(input: RegisterWebhookInput) {
  return insertWebhook(input);
}

export async function listWebhooks() {
  return findWebhooks({ isActive: true });
}

export async function removeWebhook(id: string): Promise<void> {
  const deactivated = await deactivateWebhook(id);
  if (!deactivated) throw new AppError(`Webhook ${id} not found`, 404);
}
