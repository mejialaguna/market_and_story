import { describe, expect, it } from 'vitest';

import { readJson, signupSchema } from '@/lib/account';

const base = { name: 'Ana', email: 'ana@example.com', password: 'long enough' };

describe('signupSchema', () => {
  it('cleans the email', () => {
    expect(signupSchema.parse({ ...base, email: '  Ana@Example.COM ' }).email).toBe('ana@example.com');
  });

  it('rejects short passwords, and ones bcrypt would cut off', () => {
    expect(signupSchema.safeParse({ ...base, password: 'short' }).success).toBe(false);
    expect(signupSchema.safeParse({ ...base, password: 'é'.repeat(37) }).success).toBe(false);
    expect(signupSchema.safeParse({ ...base, password: 'é'.repeat(36) }).success).toBe(true);
  });
});

describe('readJson', () => {
  const post = (type: string): Request =>
    new Request('http://x', { method: 'POST', body: '{"a":1}', headers: [['content-type', type]] });

  it('refuses types that other sites can send', async () => {
    expect(await readJson(post('text/plain'))).toBeNull();
    expect(await readJson(post('application/json'))).toEqual({ a: 1 });
  });
});
