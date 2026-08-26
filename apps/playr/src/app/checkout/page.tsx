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
    paymentMethod, setPaymentMethod,
    walletBalance, applyWallet, setApplyWallet,
    rewardsPoints, applyRewards, setApplyRewards,
    isProcessing, error, submitCheckout,
    discount, appliedCoupon, applyPromoCode,
    promoCode, setPromoCode
  } = useCheckout()

  // Calculate actual total based on checkout state
  const shippingCost = shippingMethod === 'express' ? 150 : 0;
  let finalTotal = cartSubtotal + shippingCost - discount;
  if (finalTotal < 0) finalTotal = 0;
  if (applyWallet) finalTotal -= Math.min(walletBalance, finalTotal);
  if (applyRewards) finalTotal -= Math.min(rewardsPoints / 10, finalTotal);
  if (finalTotal < 0) finalTotal = 0;

  const [easebuzzChannel, setEasebuzzChannel] = React.useState<'upi' | 'card' | 'netbanking'>('upi')

  return (
    <main className="max-w-max-width mx-auto px-margin-mobile md:px-margin-desktop pt-24 md:pt-32 pb-28 md:pb-12 min-w-0 overflow-x-hidden">
      {/* Progress Steps */}
      <div className="checkout-steps flex items-center justify-center mb-12 gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-on-secondary text-label-md font-label-md">1</div>
          <span className="text-label-md font-label-md uppercase tracking-wider">Cart</span>
        </div>
        <div className="checkout-steps__line w-12 h-[2px] bg-secondary"></div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container text-label-md font-label-md">2</div>
          <span className="text-label-md font-label-md uppercase tracking-wider font-bold">Checkout</span>
        </div>
        <div className="checkout-steps__line w-12 h-[2px] bg-outline-variant"></div>
        <div className="flex items-center gap-2 opacity-40">
          <div className="w-8 h-8 rounded-full bg-outline-variant flex items-center justify-center text-on-surface text-label-md font-label-md">3</div>
          <span className="text-label-md font-label-md uppercase tracking-wider">Success</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start min-w-0">
        {/* Left Column: Checkout Forms */}
        <div className="md:col-span-7 space-y-10 min-w-0">
          {error && (
            <div className="bg-error-container text-on-error-container p-4 rounded-xl font-label-md border border-error/20">
              {error}
            </div>
          )}

          {/* Express Checkout — Easebuzz (Card / UPI / NetBanking) */}
          <section className="space-y-6">
            <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-label-lg font-label-lg uppercase tracking-widest text-secondary flex items-center gap-2">
                Express Checkout
              </h2>
              <span className="text-[11px] uppercase tracking-widest text-secondary/70">Powered by Easebuzz</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {([
                { id: 'upi' as const, label: 'UPI' },
                { id: 'card' as const, label: 'Cards' },
                { id: 'netbanking' as const, label: 'Net Banking' },
              ]).map((option) => {
                const selected = paymentMethod === 'easebuzz' && easebuzzChannel === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setEasebuzzChannel(option.id)
                      setPaymentMethod('easebuzz')
                    }}
                    className={`h-12 min-w-0 rounded-xl flex items-center justify-center border-2 transition-all px-1 ${
                      selected
                        ? 'bg-black text-white border-black'
                        : 'bg-transparent text-on-surface border-black/80 hover:bg-black hover:text-white'
                    }`}
                  >
                    <span className="font-bold text-[11px] sm:text-sm uppercase tracking-wide text-center leading-tight">{option.label}</span>
                  </button>
                )
              })}
            </div>
            <p className="text-label-md text-secondary break-words pr-1">
              UPI, cards, and net banking are collected on Easebuzz. No card details are entered on playR.
            </p>
            <div className="relative flex items-center py-4">
              <div className="flex-grow border-t border-secondary/20"></div>
              <span className="flex-shrink mx-4 text-label-md font-label-md text-secondary uppercase tracking-widest">OR</span>
              <div className="flex-grow border-t border-secondary/20"></div>
            </div>
          </section>

          {/* Contact Information */}
          <section className="space-y-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:items-end">
              <h2 className="text-headline-sm font-headline-sm">Contact</h2>
              <span className="text-label-md font-label-md text-secondary">Have an account? <Link href="/account" className="underline">Log in</Link></span>
            </div>
            <div>
              <input 
                className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all focus:border-[#5c5c5b]" 
                placeholder="Email Address" 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </section>

          {/* Shipping Address */}
          <section className="space-y-6 transition-transform">
            <h2 className="text-headline-sm font-headline-sm">Shipping</h2>
            
            {/* Address Manager */}
            {savedAddresses.length > 0 && (
              <div className="space-y-3 mb-6">
                <p className="text-label-md font-label-md uppercase text-secondary">Saved Addresses</p>
                {savedAddresses.map((addr, idx) => {
                  const id = `saved-${idx}`;
                  return (
                    <label key={id} className={`flex flex-col p-4 border rounded-xl cursor-pointer transition-colors ${selectedAddressId === id ? 'border-primary bg-primary/5' : 'border-secondary/20 bg-surface-container-low hover:bg-surface-container'}`}>
                      <div className="flex items-center">
                        <input 
                          type="radio" 
                          name="savedAddress" 
                          className="w-4 h-4 text-primary focus:ring-primary mr-4"
                          checked={selectedAddressId === id}
                          onChange={() => {
                            setSelectedAddressId(id);
                            setShippingAddress(addr);
                          }}
                        />
                        <span className="font-bold">{addr.firstName} {addr.lastName}</span>
                      </div>
                      <p className="text-label-md text-secondary ml-8 mt-1">{addr.address}, {addr.city}, {addr.state} {addr.pinCode}</p>
                    </label>
                  )
                })}
                <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition-colors ${selectedAddressId === null ? 'border-primary bg-primary/5' : 'border-secondary/20 bg-surface-container-low hover:bg-surface-container'}`}>
                  <input 
                    type="radio" 
                    name="savedAddress" 
                    className="w-4 h-4 text-primary focus:ring-primary mr-4"
                    checked={selectedAddressId === null}
                    onChange={() => setSelectedAddressId(null)}
                  />
                  <span className="font-bold">Use a different address</span>
                </label>
              </div>
            )}

            {selectedAddressId === null && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="First Name" 
                    type="text"
                    value={shippingAddress.firstName || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, firstName: e.target.value }))}
                  />
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="Last Name" 
                    type="text"
                    value={shippingAddress.lastName || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, lastName: e.target.value }))}
                  />
                </div>
                <input 
                  className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                  placeholder="Address" 
                  type="text"
                  value={shippingAddress.address || ""}
                  onChange={(e) => setShippingAddress(prev => ({ ...prev, address: e.target.value }))}
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="City" 
                    type="text"
                    value={shippingAddress.city || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, city: e.target.value }))}
                  />
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="State" 
                    type="text"
                    value={shippingAddress.state || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, state: e.target.value }))}
                  />
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="PIN Code" 
                    type="text"
                    value={shippingAddress.pinCode || ""}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, pinCode: e.target.value }))}
                  />
                </div>
                <input 
                  className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                  placeholder="Phone" 
                  type="tel"
                  value={shippingAddress.phone || ""}
                  onChange={(e) => setShippingAddress(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
            )}
          </section>

          {/* Shipping Method */}
          <section className="space-y-6">
            <h2 className="text-headline-sm font-headline-sm">Shipping Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className={`flex flex-col justify-between p-4 border-2 rounded-xl cursor-pointer group transition-all ${shippingMethod === 'standard' ? 'border-secondary bg-white/50' : 'border-secondary/20 bg-surface-container-low hover:bg-surface-container'}`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center">
                    <input 
                      type="radio" 
                      name="shippingMethod" 
                      className="w-4 h-4 text-secondary focus:ring-secondary mr-3"
                      checked={shippingMethod === 'standard'}
                      onChange={() => setShippingMethod('standard')}
                    />
                    <span className="font-bold">Standard</span>
                  </div>
                  <span className="font-bold">Free</span>
                </div>
                <span className="text-label-md text-secondary ml-7">3-5 business days</span>
              </label>
              
              <label className={`flex flex-col justify-between p-4 border-2 rounded-xl cursor-pointer group transition-all ${shippingMethod === 'express' ? 'border-secondary bg-white/50' : 'border-secondary/20 bg-surface-container-low hover:bg-surface-container'}`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center">
                    <input 
                      type="radio" 
                      name="shippingMethod" 
                      className="w-4 h-4 text-secondary focus:ring-secondary mr-3"
                      checked={shippingMethod === 'express'}
                      onChange={() => setShippingMethod('express')}
                    />
                    <span className="font-bold">Express</span>
                  </div>
                  <span className="font-bold">₹150</span>
                </div>
                <span className="text-label-md text-secondary ml-7">1-2 business days</span>
              </label>
            </div>
            {/* Delivery Estimates */}
            <p className="text-label-md font-label-md text-secondary uppercase tracking-widest mt-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">local_shipping</span>
              Estimated Delivery: {shippingMethod === 'express' ? 'Tomorrow - 2 Days' : '3 - 5 Days'}
            </p>
          </section>

          {/* Billing Address */}
          <section className="space-y-6">
            <h2 className="text-headline-sm font-headline-sm">Billing Address</h2>
            <label className="flex items-center p-4 border border-secondary/20 rounded-xl bg-surface-container-low cursor-pointer hover:bg-surface-container transition-colors">
              <input 
                type="checkbox" 
                className="w-4 h-4 text-secondary focus:ring-secondary mr-4 rounded"
                checked={useSameForBilling}
                onChange={(e) => setUseSameForBilling(e.target.checked)}
              />
              <span className="font-bold">Same as shipping address</span>
            </label>

            {!useSameForBilling && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="First Name" type="text"
                    value={billingAddress.firstName || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, firstName: e.target.value }))}
                  />
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="Last Name" type="text"
                    value={billingAddress.lastName || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, lastName: e.target.value }))}
                  />
                </div>
                <input 
                  className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                  placeholder="Address" type="text"
                  value={billingAddress.address || ""}
                  onChange={(e) => setBillingAddress(prev => ({ ...prev, address: e.target.value }))}
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="City" type="text"
                    value={billingAddress.city || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, city: e.target.value }))}
                  />
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="State" type="text"
                    value={billingAddress.state || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, state: e.target.value }))}
                  />
                  <input 
                    className="w-full bg-surface-container-low border border-secondary/30 rounded-xl px-4 py-3 text-body-md focus:ring-2 focus:ring-secondary/50 outline-none transition-all" 
                    placeholder="PIN Code" type="text"
                    value={billingAddress.pinCode || ""}
                    onChange={(e) => setBillingAddress(prev => ({ ...prev, pinCode: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Payment Methods */}
          <section id="checkout-payment" className="space-y-6 scroll-mt-32">
            <h2 className="text-headline-sm font-headline-sm">Payment</h2>
            <div className="space-y-3">
              <label className={`flex items-center p-4 border-2 rounded-xl cursor-pointer group transition-colors ${paymentMethod === 'easebuzz' ? 'border-secondary bg-white/50' : 'border-secondary/20 bg-surface-container-low hover:bg-surface-container'}`}>
                <input 
                  checked={paymentMethod === 'easebuzz'} 
                  onChange={() => setPaymentMethod('easebuzz')}
                  className="w-4 h-4 text-secondary focus:ring-secondary mr-4" 
                  name="payment" 
                  type="radio" 
                />
                <div className="flex-grow">
                  <span className="font-bold">Card / UPI / NetBanking</span>
                  <span className="block text-label-md text-secondary mt-0.5">Powered by Easebuzz</span>
                </div>
                <span className="material-symbols-outlined text-secondary">lock</span>
              </label>
              
              <label className={`flex items-center p-4 border-2 rounded-xl cursor-pointer group transition-colors ${paymentMethod === 'cod' ? 'border-secondary bg-white/50' : 'border-secondary/20 bg-surface-container-low hover:bg-surface-container'}`}>
                <input 
                  checked={paymentMethod === 'cod'} 
                  onChange={() => setPaymentMethod('cod')}
                  className="w-4 h-4 text-secondary focus:ring-secondary mr-4" 
                  name="payment" 
                  type="radio" 
                />
                <span className="font-bold">Cash on Delivery (COD)</span>
              </label>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Summary */}
        <aside className="md:col-span-5 sticky top-24">
          <div className="p-8 rounded-2xl border border-secondary/10 space-y-8" style={{ backgroundColor: "#867b5d" }}>
            <h3 className="text-headline-sm font-headline-sm text-white">Order Summary</h3>
            
            {/* Products */}
            <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
              {cartItems.map(item => (
                <div key={item.id} className="flex gap-4">
                  <div className="relative w-20 h-20 bg-surface-variant rounded-lg overflow-hidden flex-shrink-0">
                    <Image fill alt={item.title} className="object-cover" src={item.imageSrc} />
                    <span className="absolute -top-2 -right-2 bg-secondary text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-grow flex flex-col justify-center">
                    <h4 className="text-label-lg font-label-lg text-white">{item.title}</h4>
                    <p className="text-label-md font-label-md text-white/80">{item.colorName} / {item.size}</p>
                    {item.isPersonalized && (
                      <p className="text-[11px] text-green-200 font-bold uppercase tracking-wider mt-0.5 animate-pulse">
                        Personalized: {item.playerName} ({item.playerNumber})
                      </p>
                    )}
                  </div>
                  <div className="text-label-lg font-label-lg self-center text-white">
                    ₹{item.price.toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
                      <div className="border-t border-secondary/10 pt-6">
              <div className="flex gap-2">
                <input 
                  className="flex-grow bg-surface-container border border-secondary/30 rounded-xl px-4 py-3 text-body-md outline-none" 
                  placeholder="Discount code" 
                  type="text" 
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                />
                <button 
                  onClick={() => applyPromoCode(promoCode)}
                  className="bg-secondary text-on-secondary px-6 rounded-xl font-label-lg hover:bg-secondary/90 transition-colors uppercase tracking-wider"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <p className="text-xs text-green-200 font-medium mt-2">
                  Coupon <span className="font-bold">{appliedCoupon}</span> applied (₹{discount} off)
                </p>
              )}
            </div>
            
            <div className="space-y-3 pt-4">
              <div className="flex justify-between text-body-md">
                <span className="text-white">Subtotal</span>
                <span className="font-bold text-white">₹{cartSubtotal.toLocaleString('en-IN')}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-body-md">
                  <span className="text-white">Discount</span>
                  <span className="font-bold text-green-200">- ₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-body-md">
                <span className="text-white">Shipping</span>
                <span className={`font-bold ${shippingMethod === 'standard' ? 'text-primary-container bg-primary/10 px-2 py-0.5 rounded text-sm' : 'text-white'}`}>
                  {shippingMethod === 'standard' ? 'FREE' : '₹150.00'}
                </span>
              </div>

              {/* Wallet Redemption */}
              <div className="pt-4 border-t border-secondary/20">
                <label className="flex items-start cursor-pointer group">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 mt-1 mr-3 rounded focus:ring-primary text-primary"
                    checked={applyWallet}
                    onChange={(e) => setApplyWallet(e.target.checked)}
                  />
                  <div>
                    <span className="text-white font-bold block">Apply Wallet Balance</span>
                    <span className="text-white/70 text-sm">Available: ₹{walletBalance}</span>
                  </div>
                </label>
              </div>

              {/* Rewards Redemption */}
              <div className="pt-2 pb-2 border-b border-secondary/20">
                <label className="flex items-start cursor-pointer group">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 mt-1 mr-3 rounded focus:ring-primary text-primary"
                    checked={applyRewards}
                    onChange={(e) => setApplyRewards(e.target.checked)}
                  />
                  <div>
                    <span className="text-white font-bold block">Redeem NECTAR Rewards</span>
                    <span className="text-white/70 text-sm">{rewardsPoints} Points (Value: ₹{rewardsPoints / 10})</span>
                  </div>
                </label>
              </div>

              <div className="flex justify-between items-end pt-4">
                <span className="text-headline-sm font-headline-sm text-white">Total</span>
                <div className="text-right">
                  <span className="text-label-md font-label-md block text-white/80">Including taxes</span>
                  <span className="text-headline-md font-headline-md text-white">₹{finalTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
            
            <button 
              onClick={submitCheckout}
              disabled={isProcessing}
              className="w-full bg-primary-container text-on-primary-container py-5 rounded-xl text-headline-sm font-headline-sm hover:opacity-90 transition-opacity uppercase tracking-tighter shadow-sm disabled:opacity-50"
            >
              {isProcessing ? "Processing..." : "Complete Purchase"}
            </button>
            <div className="flex items-center justify-center gap-2 text-label-md font-label-md text-white/60">
              <span className="material-symbols-outlined text-sm">verified_user</span>
              <span>Secure SSL encrypted checkout</span>
            </div>
          </div>
          
          {/* Assistance / Trust Badges */}
          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-white/30 rounded-xl border border-secondary/20">
              <span className="material-symbols-outlined text-secondary">local_shipping</span>
              <div className="text-[11px] leading-tight">
                <span className="font-bold block uppercase">Fast Shipping</span>
                <span className="text-secondary">3-5 business days</span>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-white/30 rounded-xl border border-secondary/20">
              <span className="material-symbols-outlined text-secondary">history</span>
              <div className="text-[11px] leading-tight">
                <span className="font-bold block uppercase">Easy Returns</span>
                <span className="text-secondary">30-day policy</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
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
