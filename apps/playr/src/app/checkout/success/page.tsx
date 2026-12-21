"use client"

import React, { useEffect, useState, Suspense } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

type SuccessOrder = {
  displayId?: string
  id?: string
  paymentStatus?: string
  status?: string
  total?: number
  subtotal?: number
  discountDeducted?: number
  items?: Array<{
    title: string
    quantity: number
    price: number
    size?: string
    colorName?: string
    imageSrc?: string
    playerName?: string
    playerNumber?: string
    isPersonalized?: boolean
  }>
  shippingAddress?: {
    firstName?: string
    lastName?: string
    address?: string
    city?: string
    state?: string
    pinCode?: string
    phone?: string
    email?: string
  }
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value)
}

function SuccessPageContent() {
  const searchParams = useSearchParams()
  const orderId = searchParams?.get("orderId") || ""
  const [order, setOrder] = useState<SuccessOrder | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!orderId) {
      setIsLoading(false)
      setError("No order reference on this page")
      return
    }

    setIsLoading(true)
    fetch(`/api/orders/${encodeURIComponent(orderId)}`, { credentials: "include" })
      .then(async (res) => {
        if (res.status === 401) throw new Error("Sign in to view this order")
        if (!res.ok) throw new Error("Order not found")
        return res.json()
      })
      .then((data) => {
        setOrder(data)
        setIsLoading(false)
      })
      .catch((err: Error) => {
        setError(err.message || "Unable to retrieve order details")
        setIsLoading(false)
      })
  }, [orderId])

  if (isLoading) {
    return (
      <div className="listing" style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: 32 }}>
        <p style={{ color: "var(--muted)" }}>Loading order</p>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="listing" style={{ minHeight: "60vh", textAlign: "center", padding: "80px 24px" }}>
        <h1 className="listing__title" style={{ marginBottom: 12 }}>Order details unavailable</h1>
        <p style={{ color: "var(--muted)", marginBottom: 28 }}>{error || "We could not load this order."}</p>
        <Link href="/account" className="drawer__checkout" style={{ display: "inline-block", width: "auto", padding: "14px 28px" }}>
          View account
        </Link>
      </div>
    )
  }

  const paid = order.paymentStatus === "paid" || order.status === "shipped" || order.status === "delivered"
  const address = order.shippingAddress
  const title = paid ? "Order confirmed" : "Order received"

  return (
    <div className="listing" style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px 80px" }}>
      <p className="listing__kicker" style={{ letterSpacing: 0, fontSize: 13, color: "var(--muted)" }}>
        {order.displayId || order.id}
      </p>
      <h1 className="listing__title" style={{ margin: "8px 0 12px" }}>{title}</h1>
      <p style={{ color: "var(--muted)", marginBottom: 28 }}>
        {paid
          ? "Payment is recorded. A receipt goes to the email on the order when mail is configured."
          : `Payment status: ${order.paymentStatus || "pending"}.`}
      </p>

      <div style={{ display: "grid", gap: 16 }}>
        {(order.items || []).map((item, idx) => (
          <div key={`${item.title}-${idx}`} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "12px 0", borderTop: "1px solid color-mix(in srgb, var(--ink, #111) 8%, transparent)" }}>
            <div>
              <div style={{ fontWeight: 500 }}>{item.title}</div>
              <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
                Qty {item.quantity}
                {item.size ? ` · ${item.size}` : ""}
                {item.colorName ? ` · ${item.colorName}` : ""}
                {item.isPersonalized && item.playerName ? ` · ${item.playerName} ${item.playerNumber || ""}` : ""}
              </div>
            </div>
            <div style={{ fontVariantNumeric: "tabular-nums" }}>{money(item.price * item.quantity)}</div>
          </div>
        ))}
      </div>

      {address && (
        <div style={{ marginTop: 24, color: "var(--muted)", fontSize: 14 }}>
          <div style={{ color: "inherit", fontWeight: 500, marginBottom: 4 }}>Ships to</div>
          <div>{[address.firstName, address.lastName].filter(Boolean).join(" ")}</div>
          <div>{[address.address, address.city, address.state, address.pinCode].filter(Boolean).join(", ")}</div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 28, fontWeight: 500 }}>
        <span>Amount</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{money(Number(order.total || 0))}</span>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 32 }}>
        <Link href="/collections" className="drawer__checkout" style={{ display: "inline-block", width: "auto", padding: "14px 28px" }}>
          Continue shopping
        </Link>
        <Link href="/account" className="pill pill--ghost" style={{ padding: "14px 28px" }}>
          View orders
        </Link>
      </div>
    </div>
  )
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="listing" style={{ padding: 48, textAlign: "center" }}>Loading order</div>}>
      <SuccessPageContent />
    </Suspense>
  )
}
