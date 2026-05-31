import bcrypt from 'bcrypt';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { eventBus } from '../events/EventBus';
import { UserRepository, CreateUserInput, UpdateUserInput } from '../repositories/UserRepository';
import { User, PaginationQuery } from '../types';
import { AppError } from '../middleware/errorHandler';

export interface RegisterInput {
  email: string;
  name: string;
  password: string;
  role?: User['role'];
}

export class UserService {
  constructor(private readonly repo: UserRepository = new UserRepository()) {}

  async register(input: RegisterInput): Promise<User> {
    const emailTaken = await this.repo.emailExists(input.email);
    if (emailTaken) {
      throw new AppError('Email address is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);

    const user = await this.repo.create({
      email: input.email,
      name: input.name,
      passwordHash,
      role: input.role ?? 'member',
    });

    // Emit event — handlers fire async, response is not delayed
    eventBus.emit('user.created', {
      userId: user.id,
      email: user.email,
      timestamp: new Date().toISOString(),
    });

    logger.info({ userId: user.id }, 'User registered');
    return user;
  }

  async getById(id: string): Promise<User> {
    const user = await this.repo.findById(id);
    if (!user) throw new AppError('User not found', 404);
    return user;
  }

  async list(pagination: PaginationQuery): Promise<{ users: User[]; total: number }> {
    return this.repo.findAll(pagination);
  }

  async update(id: string, input: UpdateUserInput & { email?: string }): Promise<User> {
    if (input.email) {
      const taken = await this.repo.emailExists(input.email, id);
      if (taken) throw new AppError('Email is already in use', 409);
    }

    const updated = await this.repo.update(id, input);
    if (!updated) throw new AppError('User not found', 404);

    eventBus.emit('user.updated', {
      userId: id,
      fields: Object.keys(input),
      timestamp: new Date().toISOString(),
    });

    return updated;
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.repo.delete(id);
    if (!deleted) throw new AppError('User not found', 404);

    eventBus.emit('user.deleted', {
      userId: id,
      timestamp: new Date().toISOString(),
    });

    logger.info({ userId: id }, 'User deleted');
  }
}
