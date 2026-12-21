"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const ANON_KEY = "playr_anon_id";
const SESSION_KEY = "playr_session_id";
const SESSION_TTL_MS = 30 * 60 * 1000;

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `fp_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function getAnonId(): string {
  try {
    const existing = localStorage.getItem(ANON_KEY);
    if (existing) return existing;
    const id = makeId();
    localStorage.setItem(ANON_KEY, id);
    return id;
  } catch {
    return makeId();
  }
}

function getSessionId(): string {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const now = Date.now();
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: string; ts?: number };
      if (parsed.id && parsed.ts && now - parsed.ts < SESSION_TTL_MS) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ id: parsed.id, ts: now }));
        return parsed.id;
      }
    }
    const id = makeId();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id, ts: now }));
    return id;
  } catch {
    return makeId();
  }
}

function getIngestUrl(): string {
  const fromEnv =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_FIRST_PARTY_ANALYTICS_URL : undefined;
  if (fromEnv?.trim()) return fromEnv.trim();
  return "https://ecosystem-admin-1081952187019.asia-south1.run.app/api/public/analytics/ingest";
}

export function FirstPartyTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const anonymousId = getAnonId();
    const sessionId = getSessionId();
    const utmSource = searchParams?.get("utm_source") || null;
    const utmMedium = searchParams?.get("utm_medium") || null;
    const utmCampaign = searchParams?.get("utm_campaign") || null;
    const utmContent = searchParams?.get("utm_content") || null;
    const utmTerm = searchParams?.get("utm_term") || null;

    const events: Record<string, unknown>[] = [
      {
        eventId: makeId(),
        eventName: "page_viewed",
        schemaVersion: 1,
        occurredAt: new Date().toISOString(),
        sessionId,
        anonymousId,
        consentGranted: true,
        pageUrl: window.location.href,
        pagePath: pathname || window.location.pathname,
        referrer: document.referrer || null,
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent,
        utmTerm,
      },
    ];

    if (pathname && /^\/products?\/[^/]+/.test(pathname)) {
      const slug = pathname.split("/").filter(Boolean).pop() || "";
      events.push({
        eventId: makeId(),
        eventName: "product_viewed",
        schemaVersion: 1,
        occurredAt: new Date().toISOString(),
        sessionId,
        anonymousId,
        consentGranted: true,
        pageUrl: window.location.href,
        pagePath: pathname,
        utmSource,
        utmMedium,
        utmCampaign,
        properties: {
          productId: slug,
          productTitle: document.title.replace(/\s*\|\s*playR.*$/i, "").trim() || slug,
        },
      });
    }

    fetch(getIngestUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteId: "playr", events }),
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  }, [pathname, searchParams]);

  return null;
}
