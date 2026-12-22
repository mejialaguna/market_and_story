import bcrypt from 'bcryptjs';
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

import { loginSchema } from '@/lib/account';
import { prisma } from '@/lib/db';

// Compared when the email is unknown, so both cases take the same time.
// Hash of a random value that nobody kept. The cost (12) must match the one used at signup.
const DUMMY_HASH = '$2b$12$fH7Ox1hWJ28IUwxhMBinrue2T58YIYYrC38LvBNWXvweZfp168iHe';

export const { auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (credentials) => {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        const isValid = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);

        return user?.password && isValid ? { id: user.id, name: user.name, email: user.email } : null;
      },
    }),
  ],
  callbacks: {
    session: ({ session, token }) => {
      if (token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});
