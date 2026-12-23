"use client"

import React from "react"
import Link from "next/link"
import Image from "next/image"
import { useCommerce } from "@/components/commerce/CommerceProvider"
import { CheckoutProvider, useCheckout } from "@/components/commerce/CheckoutProvider"

function CheckoutForm() {
  const { cartItems, cartSubtotal } = useCommerce()
  const {
    email, setEmail,
    savedAddresses, selectedAddressId, setSelectedAddressId,
    shippingAddress, setShippingAddress,
    useSameForBilling, setUseSameForBilling,
    billingAddress, setBillingAddress,
    shippingMethod, setShippingMethod,
    walletBalance, applyWallet, setApplyWallet,
    rewardsPoints, applyRewards, setApplyRewards,
    isProcessing, error, submitCheckout,
    discount, appliedCoupon, applyPromoCode,
    promoCode, setPromoCode,
    serverQuote,
  } = useCheckout()

  // Display uses server quote when available (GST extracted from inclusive MRP).
  const basicAmount = serverQuote?.basicAmount ?? Math.round(cartSubtotal / 1.05)
  const gstAmount = serverQuote?.gst ?? (cartSubtotal - basicAmount)
  const shippingCost = serverQuote?.shipping ?? (shippingMethod === 'express' ? 200 : 200)
  const finalTotal = serverQuote?.grandTotal ?? (cartSubtotal + shippingCost - discount)

  const optionStyle = (active: boolean): React.CSSProperties => ({
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    padding: '14px 16px',
    borderRadius: 'var(--radius-lg)',
    border: `1px solid ${active ? 'var(--fg)' : 'var(--line)'}`,
    background: active ? 'var(--chip)' : 'transparent',
    cursor: 'pointer',
  })

  return (
    <main className="page">
      {cartItems.length === 0 && (
        <section className="page-hero" style={{ padding: '48px 32px', textAlign: 'center' }}>
          <h1>Your bag is empty</h1>
          <p className="drawer__note">Add playR gear, then check out here.</p>
          <Link href="/collections/all-products" className="drawer__checkout" style={{ display: 'inline-block', width: 'auto', padding: '14px 28px', marginTop: 16 }}>
            Shop catalog
          </Link>
        </section>
      )}
      {cartItems.length > 0 && (
      <>
      <section className="page-hero" style={{ padding: '32px' }}>
        <span className="page-hero__kicker">Checkout</span>
        <h1>Secure checkout</h1>
      </section>

      <div className="cart-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {error && <p className="lmodal__error">{error}</p>}

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Express checkout</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
              <button type="button" className="pill" style={{ width: '100%', justifyContent: 'center' }} onClick={() => void submitCheckout()}>
                Pay with Easebuzz
              </button>
            </div>
            <p className="drawer__note" style={{ textAlign: 'center', marginTop: 16, marginBottom: 0 }}>UPI, cards, netbanking — or continue below</p>
          </section>

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Contact</h2>
              <span className="acct-panel__hint">
                Have an account? <Link href="/login">Log in</Link>
              </span>
            </div>
            <div className="b2b-field">
              <label htmlFor="checkout-email">Email address</label>
              <input
                id="checkout-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </section>

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Shipping</h2>
            </div>

            {savedAddresses.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                <span className="acct-panel__hint">Saved addresses</span>
                {savedAddresses.map((addr, idx) => {
                  const id = `saved-${idx}`;
                  return (
                    <label key={id} style={optionStyle(selectedAddressId === id)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={selectedAddressId === id}
                          onChange={() => {
                            setSelectedAddressId(id);
                            setShippingAddress(addr);
                          }}
                        />
                        <span style={{ fontWeight: 600 }}>{addr.firstName} {addr.lastName}</span>
                      </div>
                      <p className="drawer__note" style={{ margin: '0 0 0 26px' }}>
                        {addr.address}, {addr.city}, {addr.state} {addr.pinCode}
                      </p>
                    </label>
                  )
                })}
                <label style={optionStyle(selectedAddressId === null)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="savedAddress"
                      checked={selectedAddressId === null}
                      onChange={() => setSelectedAddressId(null)}
                    />
                    <span style={{ fontWeight: 600 }}>Use a different address</span>
                  </div>
                </label>
              </div>
            )}

            {selectedAddressId === null && (
              <div className="b2b-form__grid">
                <div className="b2b-field">
                  <label htmlFor="ship-first">First name</label>
                  <input
                    id="ship-first"
                    type="text"
                    value={shippingAddress.firstName || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, firstName: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="ship-last">Last name</label>
                  <input
                    id="ship-last"
                    type="text"
                    value={shippingAddress.lastName || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, lastName: e.target.value }))}
                  />
                </div>
                <div className="b2b-field b2b-field--full">
                  <label htmlFor="ship-address">Address</label>
                  <input
                    id="ship-address"
                    type="text"
                    value={shippingAddress.address || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="ship-city">City</label>
                  <input
                    id="ship-city"
                    type="text"
                    value={shippingAddress.city || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="ship-state">State</label>
                  <input
                    id="ship-state"
                    type="text"
                    value={shippingAddress.state || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, state: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="ship-pin">PIN code</label>
                  <input
                    id="ship-pin"
                    type="text"
                    value={shippingAddress.pinCode || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, pinCode: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="ship-phone">Phone</label>
                  <input
                    id="ship-phone"
                    type="tel"
                    value={shippingAddress.phone || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </section>

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Shipping method</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={optionStyle(shippingMethod === 'standard')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === 'standard'}
                      onChange={() => setShippingMethod('standard')}
                    />
                    <span style={{ fontWeight: 600 }}>Standard</span>
                  </div>
                  <span style={{ fontWeight: 700 }}>
                    {shippingCost === 0 ? 'FREE' : `₹${shippingCost}`}
                  </span>
                </div>
                <span className="drawer__note" style={{ margin: '0 0 0 26px' }}>3–5 business days · ₹200 under ₹999, free above</span>
              </label>
              <label style={optionStyle(shippingMethod === 'express')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === 'express'}
                      onChange={() => setShippingMethod('express')}
                    />
                    <span style={{ fontWeight: 600 }}>Express</span>
                  </div>
                  <span style={{ fontWeight: 700 }}>
                    {shippingCost === 0 ? 'FREE' : `₹${shippingCost}`}
                  </span>
                </div>
                <span className="drawer__note" style={{ margin: '0 0 0 26px' }}>1–2 business days · same shipping rules</span>
              </label>
            </div>
            <p className="drawer__note" style={{ marginTop: 12, marginBottom: 0 }}>
              Estimated delivery: {shippingMethod === 'express' ? 'Tomorrow – 2 days' : '3 – 5 days'}
            </p>
          </section>

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Billing address</h2>
            </div>
            <label style={optionStyle(useSameForBilling)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="checkbox"
                  checked={useSameForBilling}
                  onChange={(e) => setUseSameForBilling(e.target.checked)}
                />
                <span style={{ fontWeight: 600 }}>Same as shipping address</span>
              </div>
            </label>

            {!useSameForBilling && (
              <div className="b2b-form__grid" style={{ marginTop: 16 }}>
                <div className="b2b-field">
                  <label htmlFor="bill-first">First name</label>
                  <input
                    id="bill-first"
                    type="text"
                    value={billingAddress.firstName || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, firstName: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="bill-last">Last name</label>
                  <input
                    id="bill-last"
                    type="text"
                    value={billingAddress.lastName || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, lastName: e.target.value }))}
                  />
                </div>
                <div className="b2b-field b2b-field--full">
                  <label htmlFor="bill-address">Address</label>
                  <input
                    id="bill-address"
                    type="text"
                    value={billingAddress.address || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="bill-city">City</label>
                  <input
                    id="bill-city"
                    type="text"
                    value={billingAddress.city || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="bill-state">State</label>
                  <input
                    id="bill-state"
                    type="text"
                    value={billingAddress.state || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, state: e.target.value }))}
                  />
                </div>
                <div className="b2b-field">
                  <label htmlFor="bill-pin">PIN code</label>
                  <input
                    id="bill-pin"
                    type="text"
                    value={billingAddress.pinCode || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, pinCode: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </section>

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Payment</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={optionStyle(true)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    checked
                    readOnly
                    name="payment"
                    type="radio"
                  />
                  <span style={{ fontWeight: 600 }}>Easebuzz (UPI / Cards / NetBanking)</span>
                </div>
              </label>
            </div>
          </section>
        </div>

        <aside className="panel" style={{ alignSelf: 'start', position: 'sticky', top: 80 }}>
          <div className="panel__head">
            <h3 className="panel__title listing__title">Order summary</h3>
          </div>

          <div style={{ maxHeight: '40vh', overflowY: 'auto', marginBottom: 16 }}>
            {cartItems.map(item => (
              <div key={item.id} className="cartline">
                <div style={{ position: 'relative', width: 78, flexShrink: 0 }}>
                  <Image
                    src={item.imageSrc}
                    alt={item.title}
                    width={78}
                    height={98}
                    style={{ width: 78, height: 'auto', borderRadius: 10, aspectRatio: '4/5', objectFit: 'cover' }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      background: 'var(--fg)',
                      color: 'var(--page-bg)',
                      fontSize: 10,
                      width: 20,
                      height: 20,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 999,
                    }}
                  >
                    {item.quantity}
                  </span>
                </div>
                <div className="cartline__info">
                  <div className="cartline__title">{item.title}</div>
                  <div className="cartline__meta">
                    {item.colorName} / {item.size}
                    {item.isPersonalized ? ` · ${item.playerName} (${item.playerNumber})` : ''}
                  </div>
                </div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  ₹{item.price.toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          <div className="b2b-form__grid" style={{ gridTemplateColumns: '1fr auto', marginBottom: 16 }}>
            <div className="b2b-field">
              <label htmlFor="promo">Discount code</label>
              <input
                id="promo"
                type="text"
                placeholder="Promo code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="button"
                className="pill pill--ghost"
                onClick={() => applyPromoCode(promoCode)}
              >
                Apply
              </button>
            </div>
          </div>
          {appliedCoupon && (
            <p className="drawer__note" style={{ color: 'var(--fg)' }}>
              Coupon <strong>{appliedCoupon}</strong> applied (₹{discount} off)
            </p>
          )}

          <div className="drawer__total">
            <span>MRP (GST-inclusive)</span>
            <span>₹{(serverQuote?.mrpSubtotal ?? cartSubtotal).toLocaleString('en-IN')}</span>
          </div>
          {discount > 0 && (
            <div className="drawer__total">
              <span>Discount</span>
              <span>- ₹{discount.toLocaleString('en-IN')}</span>
            </div>
          )}
          <div className="drawer__total">
            <span>Basic Amount</span>
            <span>₹{basicAmount.toLocaleString('en-IN')}</span>
          </div>
          <div className="drawer__total">
            <span>GST{serverQuote ? ` (${serverQuote.taxPercent}%)` : ''}</span>
            <span>₹{gstAmount.toLocaleString('en-IN')}</span>
          </div>
          <div className="drawer__total">
            <span>Shipping</span>
            <span>{shippingCost <= 0 ? 'FREE' : `₹${shippingCost.toLocaleString('en-IN')}`}</span>
          </div>

          <label style={{ ...optionStyle(applyWallet), marginTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <input
                type="checkbox"
                checked={applyWallet}
                onChange={(e) => setApplyWallet(e.target.checked)}
                style={{ marginTop: 2 }}
              />
              <div>
                <span style={{ fontWeight: 600, display: 'block' }}>Apply wallet balance</span>
                <span className="drawer__note" style={{ margin: 0 }}>Available: ₹{walletBalance}</span>
              </div>
            </div>
          </label>

          <label style={{ ...optionStyle(applyRewards), marginTop: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <input
                type="checkbox"
                checked={applyRewards}
                onChange={(e) => setApplyRewards(e.target.checked)}
                style={{ marginTop: 2 }}
              />
              <div>
                <span style={{ fontWeight: 600, display: 'block' }}>Redeem NECTAR rewards</span>
                <span className="drawer__note" style={{ margin: 0 }}>
                  {rewardsPoints} points (value: ₹{rewardsPoints / 10})
                </span>
              </div>
            </div>
          </label>

          <div className="drawer__total" style={{ fontSize: 16, marginTop: 8 }}>
            <span>Total</span>
            <span>₹{finalTotal.toLocaleString('en-IN')}</span>
          </div>
          <p className="drawer__note">
            Basic + GST + Shipping = Grand Total. GST is split from inclusive MRP (not added on top).
          </p>

          <button
            type="button"
            onClick={submitCheckout}
            disabled={isProcessing}
            className="drawer__checkout"
            style={{ width: '100%', border: 'none', cursor: isProcessing ? 'wait' : 'pointer' }}
          >
            {isProcessing ? "Processing..." : "Complete purchase"}
          </button>
        </aside>
      </div>
      </>
      )}
    </main>
  )
}

export default function CheckoutPage() {
  return (
    <CheckoutProvider>
      <CheckoutForm />
    </CheckoutProvider>
  )
}
