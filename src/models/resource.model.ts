import { query, withTransaction } from '../utils/db';
import { v4 as uuidv4 } from 'uuid';
import { Resource } from '../types';
import { CreateResourceInput, UpdateResourceInput } from '../validators/resource.validator';

export async function insertResource(input: CreateResourceInput): Promise<Resource> {
  const id = uuidv4();
  const result = await query<Resource>(
    `INSERT INTO resources (id, name, description, status, metadata, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
     RETURNING *`,
    [id, input.name, input.description ?? null, input.status, JSON.stringify(input.metadata)]
  );
  return result.rows[0];
}

export async function findResourceById(id: string): Promise<Resource | null> {
  const result = await query<Resource>(
    'SELECT * FROM resources WHERE id = $1',
    [id]
  );
  return result.rows[0] ?? null;
}

export async function findResources(params: {
  page: number;
  limit: number;
  status?: string;
}): Promise<{ rows: Resource[]; total: number }> {
  const offset = (params.page - 1) * params.limit;
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.status) {
    conditions.push(`status = $${values.length + 1}`);
    values.push(params.status);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [dataResult, countResult] = await Promise.all([
    query<Resource>(
      `SELECT * FROM resources ${where} ORDER BY created_at DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, params.limit, offset]
    ),
    query<{ count: string }>(`SELECT COUNT(*) FROM resources ${where}`, values),
  ]);

  return {
    rows: dataResult.rows,
    total: Number(countResult.rows[0].count),
  };
}

export async function updateResourceById(
  id: string,
  input: UpdateResourceInput
): Promise<Resource | null> {
  const fields: string[] = [];
  const values: unknown[] = [];

  if (input.name !== undefined) { fields.push(`name = $${values.length + 1}`); values.push(input.name); }
  if (input.description !== undefined) { fields.push(`description = $${values.length + 1}`); values.push(input.description); }
  if (input.status !== undefined) { fields.push(`status = $${values.length + 1}`); values.push(input.status); }
  if (input.metadata !== undefined) { fields.push(`metadata = $${values.length + 1}`); values.push(JSON.stringify(input.metadata)); }

  if (fields.length === 0) return findResourceById(id);

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await query<Resource>(
    `UPDATE resources SET ${fields.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values
  );
  return result.rows[0] ?? null;
}

export async function deleteResourceById(id: string): Promise<boolean> {
  const result = await query(
    'DELETE FROM resources WHERE id = $1',
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}
