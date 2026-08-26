/**
 * Canonical origin of the PlayR app that is serving this request/page.
 * Never hardcode localhost ports. Never use a sibling app (StreetplayR :3000).
 *
 * Local: the origin of the current request (whatever port PlayR is on).
 * Production: NEXTAUTH_URL or NEXT_PUBLIC_SITE_URL if set, else request origin.
 */

export function getPlayrRequestOrigin(originFromRequest: string): string {
  if (process.env.NODE_ENV !== "production") {
    return originFromRequest.replace(/\/$/, "")
  }

  const configured = (
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    originFromRequest
  ).replace(/\/$/, "")

  return configured || originFromRequest.replace(/\/$/, "")
}

export function getClientPlayrOrigin(): string {
  if (typeof window === "undefined") return "/"
  return window.location.origin
}
