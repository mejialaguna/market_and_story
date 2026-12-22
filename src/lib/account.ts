import { z } from 'zod';

// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
const MAX_PASSWORD_BYTES = 72;

const email = z.string().trim().toLowerCase().max(200).pipe(z.email('Please enter a valid email'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Please enter your password').max(200),
});

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(80),
  email,
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .refine((value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES, 'This password is too long'),
});

/**
 * Browsers cannot send JSON to another site without that site's permission,
 * so requiring it stops other sites from posting these forms.
 */
export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return null;
  }
  return request.json().catch(() => null);
}
