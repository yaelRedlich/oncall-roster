import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../src/constants/roles';
import { UnauthorizedError } from '../../src/errors/AppError';
import * as userRepository from '../../src/repositories/user.repository';
import * as authService from '../../src/services/auth.service';
import type { UserDto } from '../../src/types/auth';
import { verifyAccessToken } from '../../src/utils/accessToken';
import { hashPassword } from '../../src/utils/password';

vi.mock('../../src/repositories/user.repository');

const user: UserDto = {
  id: '6754a1b2c3d4e5f6a7b8c9d0',
  email: 'admin@example.com',
  role: UserRole.Admin,
};
const password = 'Admin123!';
let passwordHash: string;

beforeAll(async () => {
  passwordHash = await hashPassword(password);
});

describe('authService.login', () => {
  beforeEach(() => {
    vi.mocked(userRepository.findCredentialsByEmail).mockResolvedValue({ user, passwordHash });
  });

  it('returns the user and a valid access token for correct credentials', async () => {
    const result = await authService.login({ email: user.email, password });

    expect(result.user).toEqual(user);
    expect(verifyAccessToken(result.accessToken)).toEqual({ id: user.id, role: user.role });
  });

  it('rejects a wrong password', async () => {
    await expect(authService.login({ email: user.email, password: 'Wrong123!' })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it('rejects an unknown email', async () => {
    vi.mocked(userRepository.findCredentialsByEmail).mockResolvedValue(null);

    await expect(authService.login({ email: 'nobody@example.com', password })).rejects.toThrow(
      UnauthorizedError,
    );
  });
});

describe('authService.getUserById', () => {
  it('returns the user when it exists', async () => {
    vi.mocked(userRepository.findById).mockResolvedValue(user);
    expect(await authService.getUserById(user.id)).toEqual(user);
  });

  it('rejects when the user no longer exists', async () => {
    vi.mocked(userRepository.findById).mockResolvedValue(null);
    await expect(authService.getUserById(user.id)).rejects.toThrow(UnauthorizedError);
  });
});
