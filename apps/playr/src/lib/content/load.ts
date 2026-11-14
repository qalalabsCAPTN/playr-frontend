import { draftMode } from "next/headers";
import { PLAYR_CONTENT_DEFAULTS } from "@/lib/content/registry";

function safeField(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 800 || /[<>]/.test(trimmed) || /javascript:/i.test(trimmed)) return null;
  return trimmed;
}

export async function loadPlayrContent(slug: string): Promise<Record<string, string>> {
  const defaults = { ...PLAYR_CONTENT_DEFAULTS };
  const base = process.env.PLAYR_CONTENT_API_URL;
  if (!base) return defaults;

  let draft = false;
  try {
    draft = (await draftMode()).isEnabled;
  } catch {
    draft = false;
  }

  const url = new URL(base);
  url.searchParams.set("slug", slug);
  const headers: Record<string, string> = { accept: "application/json" };
  if (draft && process.env.PLAYR_CONTENT_PREVIEW_TOKEN) {
    headers["x-playr-preview-token"] = process.env.PLAYR_CONTENT_PREVIEW_TOKEN;
  }

  try {
    const response = await fetch(url, { headers, cache: "no-store" });
    if (!response.ok) return defaults;
    const body = (await response.json()) as { data?: { fields?: Record<string, unknown> } };
    const incoming = body.data?.fields ?? {};
    for (const [key, value] of Object.entries(incoming)) {
      const safe = safeField(value);
      if (safe && key in defaults) defaults[key] = safe;
    }
    return defaults;
  } catch {
    return defaults;
  }
}
