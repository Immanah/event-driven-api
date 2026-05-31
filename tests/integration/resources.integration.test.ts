import request from 'supertest';
import { createApp } from '../../src/app';

// Mock DB and event bus so integration tests run without real Postgres
jest.mock('../../src/models/resource.model');
jest.mock('../../src/events/eventBus', () => ({
  eventBus: { emit: jest.fn(), on: jest.fn() },
  EVENTS: {
    RESOURCE_CREATED: 'resource.created',
    RESOURCE_UPDATED: 'resource.updated',
    RESOURCE_DELETED: 'resource.deleted',
  },
}));

import * as resourceModel from '../../src/models/resource.model';

const app = createApp();

const mockResource = {
  id: 'res-integration-1',
  name: 'Integration Resource',
  description: null,
  status: 'active',
  metadata: {},
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Resources API — Integration', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('POST /api/v1/resources', () => {
    it('returns 201 with resource on valid body', async () => {
      (resourceModel.insertResource as jest.Mock).mockResolvedValue(mockResource);

      const res = await request(app)
        .post('/api/v1/resources')
        .send({ name: 'Integration Resource' });

      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({ name: 'Integration Resource' });
    });

    it('returns 422 when name is missing', async () => {
      const res = await request(app)
        .post('/api/v1/resources')
        .send({ description: 'No name provided' });

      expect(res.status).toBe(422);
      expect(res.body.issues).toBeDefined();
    });

    it('returns 422 when name exceeds max length', async () => {
      const res = await request(app)
        .post('/api/v1/resources')
        .send({ name: 'a'.repeat(256) });

      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/v1/resources', () => {
    it('returns 200 with paginated list', async () => {
      (resourceModel.findResources as jest.Mock).mockResolvedValue({
        rows: [mockResource],
        total: 1,
      });

      const res = await request(app).get('/api/v1/resources');

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination).toBeDefined();
    });
  });

  describe('GET /api/v1/resources/:id', () => {
    it('returns 200 when resource exists', async () => {
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(mockResource);

      const res = await request(app).get('/api/v1/resources/res-integration-1');

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe('res-integration-1');
    });

    it('returns 404 when resource does not exist', async () => {
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(null);

      const res = await request(app).get('/api/v1/resources/ghost-id');

      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/v1/resources/:id', () => {
    it('returns 200 with updated resource', async () => {
      const updated = { ...mockResource, name: 'Updated Name' };
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(mockResource);
      (resourceModel.updateResourceById as jest.Mock).mockResolvedValue(updated);

      const res = await request(app)
        .patch('/api/v1/resources/res-integration-1')
        .send({ name: 'Updated Name' });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Updated Name');
    });
  });

  describe('DELETE /api/v1/resources/:id', () => {
    it('returns 204 on successful delete', async () => {
      (resourceModel.findResourceById as jest.Mock).mockResolvedValue(mockResource);
      (resourceModel.deleteResourceById as jest.Mock).mockResolvedValue(true);

      const res = await request(app).delete('/api/v1/resources/res-integration-1');

      expect(res.status).toBe(204);
    });
  });

  describe('GET /health', () => {
    it('returns 200 ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });
});
