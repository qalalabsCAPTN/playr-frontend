import { NextRequest, NextResponse } from "next/server";
import { draftMode } from "next/headers";

export async function GET(request: NextRequest) {
  const secret = process.env.PLAYR_CONTENT_PREVIEW_TOKEN;
  const provided = request.nextUrl.searchParams.get("secret");
  const path = request.nextUrl.searchParams.get("path") || "/";
  const safePath = path.startsWith("/") && !path.startsWith("//") ? path : "/";
  if (!secret || provided !== secret) {
    return NextResponse.json({ ok: false, error: "Preview is not authorized" }, { status: 401 });
  }
  const draft = await draftMode();
  draft.enable();
  return NextResponse.redirect(new URL(safePath, request.url));
}
