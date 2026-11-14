import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function POST(request: NextRequest) {
  const secret = process.env.PLAYR_REVALIDATE_SECRET;
  const provided = request.headers.get("x-revalidate-secret");
  if (!secret || provided !== secret) {
    return NextResponse.json({ ok: false, error: "Revalidate is not authorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { path?: string; slug?: string };
  const path = typeof body.path === "string" && body.path.startsWith("/") ? body.path : "/";
  revalidatePath(path);
  revalidatePath("/");
  return NextResponse.json({ ok: true, path });
}
