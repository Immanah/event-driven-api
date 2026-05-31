import { Router, Request, Response, NextFunction } from 'express';
import { CreateResourceSchema, UpdateResourceSchema, PaginationSchema } from '../validators/resource.validator';
import {
  createResource,
  getResource,
  listResources,
  updateResource,
  deleteResource,
} from '../services/resource.service';

const router = Router();

// GET /resources
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const params = PaginationSchema.parse(req.query);
    const result = await listResources(params);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /resources
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = CreateResourceSchema.parse(req.body);
    const resource = await createResource(input, req.actorId);
    res.status(201).json({ data: resource });
  } catch (err) { next(err); }
});

// GET /resources/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const resource = await getResource(req.params.id);
    res.json({ data: resource });
  } catch (err) { next(err); }
});

// PATCH /resources/:id
router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = UpdateResourceSchema.parse(req.body);
    const resource = await updateResource(req.params.id, input, req.actorId);
    res.json({ data: resource });
  } catch (err) { next(err); }
});

// DELETE /resources/:id
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await deleteResource(req.params.id, req.actorId);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
