"use client"

import * as React from "react"
import Link from "next/link"
import { useCommerce } from "@/components/commerce/CommerceProvider"
import { useAccount } from "@/components/account/AccountProvider"
import { formatPrice } from "@/lib/bluorng-data"

export default function CartPage() {
  const { cartItems, cartSubtotal, updateCartQuantity, removeFromCart } = useCommerce()
  const { xpState } = useAccount()

  if (cartItems.length === 0) {
    return (
      <main className="ui-page">
        <div className="drawer__empty" style={{ paddingTop: 80 }}>
          <h2>Your bag is empty!</h2>
          <p>Let&apos;s get started</p>
          <Link href="/collections/all-products" className="pill">
            Shop now
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="ui-page ui-page--wide">
      <div className="listing__head">
        <h1 className="listing__title">Your bag ({cartItems.length})</h1>
      </div>

      <div className="cart-layout">
        <div className="ui-card">
          {cartItems.map((item) => (
            <div key={item.id} className="cartline">
              <img src={item.imageSrc} alt={item.title} />
              <div className="cartline__info">
                <div className="cartline__title">{item.title}</div>
                <div className="cartline__meta">
                  Size: {item.size} · {formatPrice(item.price)}
                  {item.isPersonalized ? ` · ${item.playerName} (${item.playerNumber})` : ''}
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <div className="qty">
                    <button onClick={() => updateCartQuantity(item.id, item.quantity - 1)}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateCartQuantity(item.id, item.quantity + 1)}>+</button>
                  </div>
                  <button className="cartline__remove" onClick={() => removeFromCart(item.id)}>
                    Remove
                  </button>
                </div>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{formatPrice(item.price * item.quantity)}</div>
            </div>
          ))}
        </div>

        <aside className="ui-card" style={{ alignSelf: 'start', position: 'sticky', top: 80 }}>
          <div className="drawer__total">
            <span>Estimated total</span>
            <span>{formatPrice(cartSubtotal)}</span>
          </div>
          <p className="drawer__note">Taxes included. Discounts and shipping calculated at checkout.</p>
          {xpState ? (
            <p className="ui-sub" style={{ marginBottom: 14 }}>
              {xpState.currentTier.name} · <Link href="/rewards">View rewards</Link>
            </p>
          ) : (
            <p className="ui-sub" style={{ marginBottom: 14 }}>
              <Link href="/login">Sign in</Link> to earn XP
            </p>
          )}
          <Link href="/checkout" className="drawer__checkout" style={{ display: 'block' }}>
            Check out
          </Link>
        </aside>
      </div>
    </main>
  )
}
