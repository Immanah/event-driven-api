import { UserService } from '../../src/services/UserService';
import { UserRepository } from '../../src/repositories/UserRepository';
import { eventBus } from '../../src/events/EventBus';
import { AppError } from '../../src/middleware/errorHandler';

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('../../src/repositories/UserRepository');
jest.mock('../../src/events/EventBus', () => ({
  eventBus: { emit: jest.fn() },
}));

const MockUserRepo = UserRepository as jest.MockedClass<typeof UserRepository>;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const mockUser = {
  id: 'user-uuid-1',
  email: 'alice@example.com',
  name: 'Alice',
  role: 'member' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('UserService', () => {
  let service: UserService;
  let repoMock: jest.Mocked<UserRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    repoMock = new MockUserRepo() as jest.Mocked<UserRepository>;
    (MockUserRepo as jest.Mock).mockReturnValue(repoMock);
    service = new UserService(repoMock);
  });

  // ── register() ──────────────────────────────────────────────────────────────

  describe('register()', () => {
    const validInput = {
      email: 'alice@example.com',
      name: 'Alice',
      password: 'securePass123',
    };

    it('creates a user and emits user.created event', async () => {
      repoMock.emailExists.mockResolvedValue(false);
      repoMock.create.mockResolvedValue(mockUser);

      const result = await service.register(validInput);

      expect(repoMock.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'alice@example.com', name: 'Alice' })
      );
      expect(eventBus.emit).toHaveBeenCalledWith('user.created', expect.objectContaining({
        userId: mockUser.id,
        email: mockUser.email,
      }));
      expect(result).toEqual(mockUser);
    });

    it('throws 409 if email is already registered', async () => {
      repoMock.emailExists.mockResolvedValue(true);

      await expect(service.register(validInput)).rejects.toMatchObject({
        statusCode: 409,
        message: expect.stringContaining('already registered'),
      });

      expect(repoMock.create).not.toHaveBeenCalled();
      expect(eventBus.emit).not.toHaveBeenCalled();
    });

    it('hashes the password before storing it', async () => {
      repoMock.emailExists.mockResolvedValue(false);
      repoMock.create.mockResolvedValue(mockUser);

      await service.register(validInput);

      const createCall = repoMock.create.mock.calls[0][0];
      expect(createCall.passwordHash).not.toBe(validInput.password);
      expect(createCall.passwordHash).toMatch(/^\$2b\$/); // bcrypt prefix
    });
  });

  // ── getById() ─────────────────────────────────────────────────────────────

  describe('getById()', () => {
    it('returns the user when found', async () => {
      repoMock.findById.mockResolvedValue(mockUser);
      const result = await service.getById('user-uuid-1');
      expect(result).toEqual(mockUser);
    });

    it('throws 404 when user does not exist', async () => {
      repoMock.findById.mockResolvedValue(null);
      await expect(service.getById('missing-id')).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ── update() ─────────────────────────────────────────────────────────────

  describe('update()', () => {
    it('updates user and emits user.updated event', async () => {
      repoMock.emailExists.mockResolvedValue(false);
      repoMock.update.mockResolvedValue({ ...mockUser, name: 'Alice Updated' });

      const result = await service.update('user-uuid-1', { name: 'Alice Updated' });

      expect(result.name).toBe('Alice Updated');
      expect(eventBus.emit).toHaveBeenCalledWith('user.updated', expect.objectContaining({
        userId: 'user-uuid-1',
        fields: ['name'],
      }));
    });

    it('throws 409 when new email is taken by another user', async () => {
      repoMock.emailExists.mockResolvedValue(true);
      await expect(service.update('user-uuid-1', { email: 'taken@example.com' }))
        .rejects.toMatchObject({ statusCode: 409 });
    });
  });

  // ── remove() ─────────────────────────────────────────────────────────────

  describe('remove()', () => {
    it('deletes user and emits user.deleted event', async () => {
      repoMock.delete.mockResolvedValue(true);
      await service.remove('user-uuid-1');
      expect(eventBus.emit).toHaveBeenCalledWith('user.deleted', expect.objectContaining({
        userId: 'user-uuid-1',
      }));
    });

    it('throws 404 when user does not exist', async () => {
      repoMock.delete.mockResolvedValue(false);
      await expect(service.remove('missing-id')).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
