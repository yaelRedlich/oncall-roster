import type { Types } from 'mongoose';
import type { UserRole } from '../constants/roles';
import { UserModel } from '../models/user.model';
import type { UserDto } from '../types/auth';

export interface UserCredentials {
  user: UserDto;
  passwordHash: string;
}

export async function findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
  const user = await UserModel.findOne({ email }).select('+passwordHash').lean();
  return user && { user: toUserDto(user), passwordHash: user.passwordHash };
}

export async function findById(userId: string): Promise<UserDto | null> {
  const user = await UserModel.findById(userId).lean();
  return user && toUserDto(user);
}

function toUserDto(user: { _id: Types.ObjectId; email: string; role: UserRole }): UserDto {
  return { id: user._id.toString(), email: user.email, role: user.role };
}
