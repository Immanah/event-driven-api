import { createResource, getResource, deleteResource } from '../../src/services/resource.service';
import * as resourceModel from '../../src/models/resource.model';
import { eventBus } from '../../src/events/eventBus';

jest.mock('../../src/models/resource.model');
jest.mock('../../src/events/eventBus', () => ({
  eventBus: { emit: jest.fn() },
  EVENTS: {
    RESOURCE_CREATED: 'resource.created',
    RESOURCE_UPDATED: 'resource.updated',
    RESOURCE_DELETED: 'resource.deleted',
  },
}));

const mockResource = {
  id: 'res-1',
  name: 'Test Resource',
  description: null,
  status: 'active' as const,
  metadata: {},
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('ResourceService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('createResource()', () => {
    it('inserts and returns a resource', async () => {
      (resourceModel.insertResource as jest.Mock).mockResolvedValue(mockResource);

      const result = await createResource({ name: 'Test Resource', status: 'active', metadata: {} });

      expect(result).toEqual(mockResource);
      expect(resourceModel.insertResource).toHaveBeenCalledTimes(1);
    });

    it('emits resource.created event', async () => {
      (resourceModel.insertResource as jest.Mock).mockResolvedValue(mockResource);

      await createResource({ name: 'Test', status: 'active', metadata: {} }, 'actor-1');

      expect(eventBus.emit).toHaveBeenCalledWith(
        'resource.created',
        expect.objectContaining({ resource: mockResource, actorId: 'actor-1' })
      );
    });
  });

  describe('getResource()', () => {
    it('returns resource when found', async () => {
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(mockResource);
      const result = await getResource('res-1');
      expect(result).toEqual(mockResource);
    });

    it('throws 404 AppError when not found', async () => {
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(null);
      await expect(getResource('missing')).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('deleteResource()', () => {
    it('deletes and emits resource.deleted event', async () => {
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(mockResource);
      (resourceModel.deleteResourceById as jest.Mock).mockResolvedValue(true);

      await deleteResource('res-1', 'actor-2');

      expect(eventBus.emit).toHaveBeenCalledWith(
        'resource.deleted',
        expect.objectContaining({ resourceId: 'res-1' })
      );
    });

    it('throws 404 when resource does not exist', async () => {
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(null);
      await expect(deleteResource('ghost')).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
