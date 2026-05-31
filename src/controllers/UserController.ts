import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { UserService } from '../services/UserService';
import { ApiResponse, PaginationMeta } from '../types';

const RegisterSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['admin', 'member', 'viewer']).optional(),
});

const UpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  role: z.enum(['admin', 'member', 'viewer']).optional(),
}).refine((data) => Object.keys(data).length > 0, 'At least one field is required');

const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export class UserController {
  constructor(private readonly service: UserService = new UserService()) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = RegisterSchema.parse(req.body);
      const user = await this.service.register(body);
      res.status(201).json({ data: user } satisfies ApiResponse<typeof user>);
    } catch (err) {
      next(err);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, limit } = PaginationSchema.parse(req.query);
      const { users, total } = await this.service.list({ page, limit });

      const meta: PaginationMeta = { page, limit, total, pages: Math.ceil(total / limit) };
      res.json({ data: users, meta });
    } catch (err) {
      next(err);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.service.getById(req.params.id);
      res.json({ data: user });
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = UpdateSchema.parse(req.body);
      const user = await this.service.update(req.params.id, body);
      res.json({ data: user });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.service.remove(req.params.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
