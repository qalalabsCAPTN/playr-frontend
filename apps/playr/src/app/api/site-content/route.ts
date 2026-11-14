import { NextRequest, NextResponse } from "next/server";
import { loadPlayrContent } from "@/lib/content/load";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") || "home";
  const fields = await loadPlayrContent(slug);
  return NextResponse.json({ fields }, { headers: { "Cache-Control": "no-store" } });
}
