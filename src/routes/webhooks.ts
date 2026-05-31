import { Router, Request, Response, NextFunction } from 'express';
import { RegisterWebhookSchema } from '../validators/webhook.validator';
import { registerWebhook, listWebhooks, removeWebhook } from '../services/webhook.service';

const router = Router();

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = RegisterWebhookSchema.parse(req.body);
    const webhook = await registerWebhook(input);
    res.status(201).json({ data: webhook });
  } catch (err) { next(err); }
});

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const webhooks = await listWebhooks();
    res.json({ data: webhooks });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await removeWebhook(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
