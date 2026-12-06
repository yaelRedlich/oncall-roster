import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../src/utils/password';

describe('password', () => {
  it('accepts the correct password', async () => {
    const hash = await hashPassword('Correct123!');
    expect(await verifyPassword('Correct123!', hash)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hashPassword('Correct123!');
    expect(await verifyPassword('Wrong123!', hash)).toBe(false);
  });

  it('rejects when there is no stored hash (unknown user)', async () => {
    expect(await verifyPassword('anything', undefined)).toBe(false);
  });
});
