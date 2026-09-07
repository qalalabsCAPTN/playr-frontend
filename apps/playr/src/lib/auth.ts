import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import FacebookProvider from 'next-auth/providers/facebook';
import { hashPasswordForStorage, verifyPassword } from '@/lib/password';

export { hashPasswordForStorage, verifyPassword };

function buildProviders(): NextAuthOptions['providers'] {
  const providers: NextAuthOptions['providers'] = [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'user@playr.in' },
        password: { label: 'Password', type: 'password' },
        phone: { label: 'Phone', type: 'text' },
        otp: { label: 'OTP', type: 'text' },
      },
      async authorize(credentials) {
        if (!process.env.AUTH_SECRET && process.env.NODE_ENV === 'production') {
          console.error('[auth] AUTH_SECRET missing in production');
          return null;
        }

        // Phone OTP path (server verifies against OTP store when configured)
        if (credentials?.phone && credentials?.otp) {
          try {
            const { verifyPhoneOtp } = await import('@/lib/auth/otp');
            const user = await verifyPhoneOtp(credentials.phone, credentials.otp);
            if (user) return user;
          } catch (e) {
            console.error('OTP authorize error', e);
          }
          return null;
        }

        if (!credentials?.email || !credentials?.password) return null;

        try {
          const { authenticatePlayrEmailPassword } = await import('@/lib/db/users');
          const user = await authenticatePlayrEmailPassword(
            credentials.email,
            credentials.password
          );
          if (user) {
            return {
              id: user.id,
              name: user.name,
              email: user.email,
              role: 'member',
            };
          }
        } catch (e) {
          console.error('NextAuth authorize DB error', e);
        }
        return null;
      },
    }),
  ];

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.push(
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        allowDangerousEmailAccountLinking: true,
      })
    );
  }

  if (process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET) {
    providers.push(
      FacebookProvider({
        clientId: process.env.FACEBOOK_CLIENT_ID,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
        allowDangerousEmailAccountLinking: true,
      })
    );
  }

  return providers;
}

export const authOptions: NextAuthOptions = {
  providers: buildProviders(),
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google' || account?.provider === 'facebook') {
        if (!user.email) return false;
        try {
          const { ensurePlayrCustomer } = await import('@/lib/db/users');
          const ensured = await ensurePlayrCustomer({
            email: user.email,
            name: user.name,
          });
          user.id = ensured.id;
          (user as { role?: string }).role = 'member';
        } catch (e) {
          console.error('OAuth ensure customer failed', e);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        // Never honor client-supplied elevated roles
        token.role = 'member';
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string; role?: string }).id = token.id as string;
        (session.user as { id?: string; role?: string }).role = 'member';
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      const site = (process.env.NEXT_PUBLIC_SITE_URL || baseUrl).replace(/\/$/, '');
      if (url.startsWith('/')) return `${site}${url}`;
      try {
        const u = new URL(url);
        if (u.origin === site || u.origin === baseUrl) return url;
      } catch {
        /* ignore */
      }
      return site;
    },
  },
  pages: {
    signIn: '/login',
  },
  secret:
    process.env.AUTH_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? undefined
      : 'dev-only-auth-secret-not-for-production'),
};
