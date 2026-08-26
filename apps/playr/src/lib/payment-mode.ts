/**
 * Explicit storefront payment mode.
 *
 * NEXT_PUBLIC_PAYMENT_MODE=mock | test | production
 *
 * Rules:
 * - Development (NODE_ENV !== "production") never uses the live Razorpay SDK,
 *   even if a rzp_live_ key is present in env.
 * - Production gateway requires ALL of:
 *   NODE_ENV=production, NEXT_PUBLIC_PAYMENT_MODE=production,
 *   NEXT_PUBLIC_RAZORPAY_KEY starting with rzp_live_,
 *   and a server RAZORPAY_SECRET that is not the development placeholder.
 * - Unset PAYMENT_MODE defaults to mock. Production NODE_ENV alone is not enough.
 */

export type PaymentMode = "mock" | "test" | "production"

const DEV_SECRET_PLACEHOLDERS = new Set([
  "",
  "development_secret",
  "development_webhook_secret",
])

function readExplicitMode(): PaymentMode | null {
  const raw = (process.env.NEXT_PUBLIC_PAYMENT_MODE || "").toLowerCase().trim()
  if (raw === "mock" || raw === "test" || raw === "production") return raw
  return null
}

export function getPaymentMode(): PaymentMode {
  const explicit = readExplicitMode()
  const isProdRuntime = process.env.NODE_ENV === "production"
  const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY || ""

  if (!isProdRuntime) {
    if (explicit === "test") return "test"
    return "mock"
  }

  if (explicit === "production" && key.startsWith("rzp_live_")) {
    return "production"
  }

  if (explicit === "test") return "test"
  return "mock"
}

export function isLiveRazorpayEnabled(): boolean {
  if (getPaymentMode() !== "production") return false
  if (process.env.NODE_ENV !== "production") return false
  const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY || ""
  if (!key.startsWith("rzp_live_")) return false
  const secret = process.env.RAZORPAY_SECRET || ""
  if (DEV_SECRET_PLACEHOLDERS.has(secret)) return false
  return true
}

/** Client-safe: live SDK may load only in a production runtime with an explicit live key. */
export function shouldLoadRazorpaySdk(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    getPaymentMode() === "production" &&
    (process.env.NEXT_PUBLIC_RAZORPAY_KEY || "").startsWith("rzp_live_")
  )
}
