import {
  insertResource,
  findResourceById,
  findResources,
  updateResourceById,
  deleteResourceById,
} from '../models/resource.model';
import { eventBus, EVENTS } from '../events/eventBus';
import { AppError } from '../middleware/errorHandler';
import { CreateResourceInput, UpdateResourceInput } from '../validators/resource.validator';
import { PaginatedResult, Resource } from '../types';

export async function createResource(
  input: CreateResourceInput,
  actorId?: string
): Promise<Resource> {
  const resource = await insertResource(input);

  // Emit event — listeners handle webhook dispatch asynchronously
  eventBus.emit(EVENTS.RESOURCE_CREATED, { resource, actorId });

  return resource;
}

export async function getResource(id: string): Promise<Resource> {
  const resource = await findResourceById(id);
  if (!resource) throw new AppError(`Resource ${id} not found`, 404, 'RESOURCE_NOT_FOUND');
  return resource;
}

export async function listResources(params: {
  page: number;
  limit: number;
  status?: string;
}): Promise<PaginatedResult<Resource>> {
  const { rows, total } = await findResources(params);
  return {
    data: rows,
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      pages: Math.ceil(total / params.limit),
    },
  };
}

export async function updateResource(
  id: string,
  input: UpdateResourceInput,
  actorId?: string
): Promise<Resource> {
  const existing = await findResourceById(id);
  if (!existing) throw new AppError(`Resource ${id} not found`, 404, 'RESOURCE_NOT_FOUND');

  const updated = await updateResourceById(id, input);
  if (!updated) throw new AppError('Update failed', 500);

  eventBus.emit(EVENTS.RESOURCE_UPDATED, { resource: updated, actorId });

  return updated;
}

export async function deleteResource(id: string, actorId?: string): Promise<void> {
  const existing = await findResourceById(id);
  if (!existing) throw new AppError(`Resource ${id} not found`, 404, 'RESOURCE_NOT_FOUND');

  const deleted = await deleteResourceById(id);
  if (!deleted) throw new AppError('Delete failed', 500);

  eventBus.emit(EVENTS.RESOURCE_DELETED, { resourceId: id, actorId });
}
