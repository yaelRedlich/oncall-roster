import { UnauthorizedError } from '../errors/AppError';
import * as userRepository from '../repositories/user.repository';
import type { LoginInput } from '../schemas/auth.schemas';
import type { UserDto } from '../types/auth';
import { signAccessToken } from '../utils/accessToken';
import { verifyPassword } from '../utils/password';

interface LoginResult {
  user: UserDto;
  accessToken: string;
}

export async function login({ email, password }: LoginInput): Promise<LoginResult> {
  const credentials = await userRepository.findCredentialsByEmail(email);
  const isPasswordValid = await verifyPassword(password, credentials?.passwordHash);

  // Same error for unknown email and wrong password, so emails cannot be enumerated
  if (!credentials || !isPasswordValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const { user } = credentials;
  return { user, accessToken: signAccessToken({ id: user.id, role: user.role }) };
}

export async function getUserById(userId: string): Promise<UserDto> {
  const user = await userRepository.findById(userId);
  if (!user) throw new UnauthorizedError();
  return user;
}
