import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

// Compared against when the user does not exist, so the response time does not reveal it
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing', SALT_ROUNDS);

export function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

/** Always runs a bcrypt comparison, even when there is no hash to compare against. */
export async function verifyPassword(
  plainPassword: string,
  passwordHash: string | undefined,
): Promise<boolean> {
  const matches = await bcrypt.compare(plainPassword, passwordHash ?? DUMMY_PASSWORD_HASH);
  return passwordHash !== undefined && matches;
}
