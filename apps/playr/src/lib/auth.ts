import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "user@playr.in" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        try {
          const { getDbUserByEmail } = require('@playr/nectar-core');
          const user = await getDbUserByEmail(credentials.email);
          if (user && user.password === credentials.password) {
            return { id: user.id, name: `${user.firstName} ${user.lastName}`, email: user.email };
          }
        } catch (e) {
          console.error("NextAuth authorize DB error", e);
        }
        return null;
      }
    })
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`
      try {
        const dest = new URL(url)
        if (dest.origin === baseUrl) return url
        // Local multi-app: NextAuth defaults baseUrl to :3000 (StreetplayR).
        // Keep PlayR on the origin that actually served this session.
        if (process.env.NODE_ENV !== "production") {
          const destHost = dest.hostname
          if (destHost === "localhost" || destHost === "127.0.0.1") {
            return url
          }
        }
      } catch {
        // fall through
      }
      return baseUrl
    }
  },
  pages: {
    signIn: '/login',
  },
  secret: process.env.AUTH_SECRET || "default_development_secret_please_change_in_prod",
};
