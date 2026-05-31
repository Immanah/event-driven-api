import { query } from '../utils/db';
import { v4 as uuidv4 } from 'uuid';
import { generateToken } from '../utils/crypto';
import { WebhookSubscription } from '../types';
import { RegisterWebhookInput } from '../validators/webhook.validator';

export async function insertWebhook(
  input: RegisterWebhookInput
): Promise<WebhookSubscription & { signingSecret: string }> {
  const id = uuidv4();
  const signingSecret = generateToken(32);

  await query(
    `INSERT INTO webhook_subscriptions (id, endpoint, events, signing_secret, is_active, created_at)
     VALUES ($1, $2, $3, $4, true, NOW())`,
    [id, input.endpoint, JSON.stringify(input.events), signingSecret]
  );

  return {
    id,
    endpoint: input.endpoint,
    events: input.events,
    signingSecret,
    isActive: true,
    createdAt: new Date(),
  };
}

export async function findWebhooks(filters?: { isActive?: boolean }): Promise<WebhookSubscription[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters?.isActive !== undefined) {
    conditions.push(`is_active = $${values.length + 1}`);
    values.push(filters.isActive);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query<WebhookSubscription>(
    `SELECT id, endpoint, events, is_active, created_at FROM webhook_subscriptions ${where}`,
    values
  );
  return result.rows;
}

export async function deactivateWebhook(id: string): Promise<boolean> {
  const result = await query(
    'UPDATE webhook_subscriptions SET is_active = false WHERE id = $1',
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}
