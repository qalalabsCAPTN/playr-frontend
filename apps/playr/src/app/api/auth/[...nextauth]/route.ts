import NextAuth from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";
import { getPlayrRequestOrigin } from "@/lib/site-origin";

function handler(req: NextRequest, context: any) {
  const origin = getPlayrRequestOrigin(req.nextUrl.origin);
  if (process.env.NODE_ENV !== "production") {
    process.env.NEXTAUTH_URL = origin;
  } else if (!process.env.NEXTAUTH_URL) {
    process.env.NEXTAUTH_URL = process.env.NEXT_PUBLIC_SITE_URL || origin;
  }
  return NextAuth(authOptions)(req, context);
}

export { handler as GET, handler as POST };
