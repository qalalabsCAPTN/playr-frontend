"use client";

import { useEffect, useState } from "react";
import { PLAYR_CONTENT_DEFAULTS } from "@/lib/content/registry";

const SLUG_FOR_PREFIX: Record<string, string> = {
  contact: "contact",
  b2b: "b2b",
  faq: "faq",
  support: "support",
  track: "track-shipment",
  offers: "offers",
  rewards: "rewards",
};

export function useRemotePlayrField(key: string): string {
  const fallback = PLAYR_CONTENT_DEFAULTS[key] ?? "";
  const [value, setValue] = useState(fallback);
  useEffect(() => {
    const slug = SLUG_FOR_PREFIX[key.split(".")[0] ?? ""] ?? "home";
    let cancelled = false;
    fetch(`/api/site-content?slug=${encodeURIComponent(slug)}`)
      .then((response) => response.json())
      .then((body: { fields?: Record<string, string> }) => {
        const next = body.fields?.[key];
        if (!cancelled && typeof next === "string" && next.trim() && !/[<>]/.test(next)) setValue(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [key]);
  return value;
}
