import { PoolClient } from 'pg';
import { query, getClient } from '../config/database';
import { User, PaginationQuery } from '../types';

export interface CreateUserInput {
  email: string;
  name: string;
  passwordHash: string;
  role?: User['role'];
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  role?: User['role'];
}

export interface PaginatedUsers {
  users: User[];
  total: number;
}

export class UserRepository {
  async findById(id: string, client?: PoolClient): Promise<User | null> {
    const db = client ?? { query: (text: string, params?: unknown[]) => query(text, params) };
    const result = await db.query<User>(
      `SELECT id, email, name, role, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0] ?? null;
  }

  async findByEmail(email: string): Promise<(User & { passwordHash: string }) | null> {
    const result = await query<User & { passwordHash: string }>(
      `SELECT id, email, name, role, password_hash AS "passwordHash",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM users WHERE email = $1`,
      [email]
    );
    return result.rows[0] ?? null;
  }

  async findAll({ page = 1, limit = 20 }: PaginationQuery): Promise<PaginatedUsers> {
    const offset = (page - 1) * limit;
    const [rows, count] = await Promise.all([
      query<User>(
        `SELECT id, email, name, role, created_at AS "createdAt", updated_at AS "updatedAt"
         FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      query<{ count: string }>('SELECT COUNT(*) FROM users'),
    ]);
    return { users: rows.rows, total: parseInt(count.rows[0].count, 10) };
  }

  async create(input: CreateUserInput): Promise<User> {
    const result = await query<User>(
      `INSERT INTO users (id, email, name, password_hash, role, created_at, updated_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), NOW())
       RETURNING id, email, name, role, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [input.email, input.name, input.passwordHash, input.role ?? 'member']
    );
    return result.rows[0];
  }

  async update(id: string, input: UpdateUserInput): Promise<User | null> {
    const result = await query<User>(
      `UPDATE users
       SET name         = COALESCE($1, name),
           email        = COALESCE($2, email),
           role         = COALESCE($3, role),
           updated_at   = NOW()
       WHERE id = $4
       RETURNING id, email, name, role, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [input.name ?? null, input.email ?? null, input.role ?? null, id]
    );
    return result.rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await query('DELETE FROM users WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async emailExists(email: string, excludeId?: string): Promise<boolean> {
    const result = await query<{ exists: boolean }>(
      `SELECT EXISTS(
         SELECT 1 FROM users WHERE email = $1 ${excludeId ? 'AND id != $2' : ''}
       ) AS exists`,
      excludeId ? [email, excludeId] : [email]
    );
    return result.rows[0].exists;
  }
}
