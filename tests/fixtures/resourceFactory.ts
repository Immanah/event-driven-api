import { v4 as uuidv4 } from 'uuid';
import { Resource } from '../../src/types';

export function buildResource(overrides: Partial<Resource> = {}): Resource {
  return {
    id: uuidv4(),
    name: 'Test Resource',
    description: null,
    status: 'active',
    metadata: {},
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function buildResourceList(count: number, overrides: Partial<Resource> = {}): Resource[] {
  return Array.from({ length: count }, (_, i) =>
    buildResource({ name: `Resource ${i + 1}`, ...overrides })
  );
}
