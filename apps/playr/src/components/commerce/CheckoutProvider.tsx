"use client"

import React, { createContext, useCallback, useContext, useEffect, useState } from "react"
import { ShippingAddress, PaymentMethod, ShippingMethod } from "@playr/nectar-core"
import { useRouter } from "next/navigation"
import { useCommerce } from "./CommerceProvider"
import { useSession } from "next-auth/react"

/* eslint-disable no-unused-vars */
interface CheckoutContextType {
  email: string;
  setEmail: (email: string) => void;
  savedAddresses: ShippingAddress[];
  selectedAddressId: string | null;
  setSelectedAddressId: (id: string | null) => void;
  shippingAddress: Partial<ShippingAddress>;
  setShippingAddress: React.Dispatch<React.SetStateAction<Partial<ShippingAddress>>>;
  useSameForBilling: boolean;
  setUseSameForBilling: (val: boolean) => void;
  billingAddress: Partial<ShippingAddress>;
  setBillingAddress: React.Dispatch<React.SetStateAction<Partial<ShippingAddress>>>;
  shippingMethod: ShippingMethod;
  setShippingMethod: (method: ShippingMethod) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  promoCode: string;
  setPromoCode: (code: string) => void;
  walletBalance: number;
  applyWallet: boolean;
  setApplyWallet: (val: boolean) => void;
  rewardsPoints: number;
  applyRewards: boolean;
  setApplyRewards: (val: boolean) => void;
  isProcessing: boolean;
  error: string | null;
  submitCheckout: () => Promise<void>;
  discount: number;
  appliedCoupon: string | null;
  applyPromoCode: (code: string) => Promise<boolean>;
  serverQuote: {
    basicAmount: number;
    gst: number;
    shipping: number;
    grandTotal: number;
    mrpSubtotal: number;
    taxPercent: number;
  } | null;
  refreshQuote: () => Promise<void>;
}
/* eslint-enable no-unused-vars */

const CheckoutContext = createContext<CheckoutContextType | undefined>(undefined)

export function CheckoutProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { cartItems, cartSubtotal, clearCart } = useCommerce()
  const { data: session } = useSession()

  const [email, setEmail] = useState("")
  const [savedAddresses, setSavedAddresses] = useState<ShippingAddress[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [shippingAddress, setShippingAddress] = useState<Partial<ShippingAddress>>({})
  const [useSameForBilling, setUseSameForBilling] = useState(true)
  const [billingAddress, setBillingAddress] = useState<Partial<ShippingAddress>>({})
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("easebuzz" as PaymentMethod)
  const [promoCode, setPromoCode] = useState("")
  const [walletBalance, setWalletBalance] = useState(0)
  const [applyWallet, setApplyWallet] = useState(false)
  const [rewardsPoints, setRewardsPoints] = useState(0)
  const [applyRewards, setApplyRewards] = useState(false)
  const [discount, setDiscount] = useState(0)
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [serverQuote, setServerQuote] = useState<CheckoutContextType['serverQuote']>(null)

  useEffect(() => {
    if (session?.user) {
      const userId = (session.user as { id?: string }).id;
      setEmail(session.user.email || "");
      if (!userId) return;
      fetch(`/api/identity/users/${userId}`)
        .then(res => res.json())
        .then(user => {
          if (user) {
            setWalletBalance(user.walletBalance || 0);
            setRewardsPoints(user.rewardsPoints || 0);
            if (user.addresses && user.addresses.length > 0) {
              setSavedAddresses(user.addresses);
              setSelectedAddressId(`saved-0`);
              setShippingAddress(user.addresses[0]);
            }
          }
        })
        .catch(err => console.error("Error loading checkout profile", err));
    }
  }, [session]);

  const shipCountry = (shippingAddress as { country?: string }).country || 'IN';

  const refreshQuote = useCallback(async () => {
    if (cartItems.length === 0) {
      setServerQuote(null);
      return;
    }
    try {
      const res = await fetch('/api/checkout/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines: cartItems.map((item) => ({
            price: item.price,
            quantity: item.quantity,
          })),
          discount,
          country: shipCountry,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setServerQuote({
        basicAmount: data.breakdown.basicAmount,
        gst: data.breakdown.gst,
        shipping: data.breakdown.shipping,
        grandTotal: data.breakdown.grandTotal,
        mrpSubtotal: data.mrpSubtotal,
        taxPercent: data.taxPercent,
      });
    } catch {
      /* quote refresh is best-effort for UI; create re-quotes server-side */
    }
  }, [cartItems, discount, shipCountry]);

  useEffect(() => {
    refreshQuote();
  }, [refreshQuote]);

  const applyPromoCode = async (code: string) => {
    if (!code.trim()) return false;
    setError(null);
    try {
      const res = await fetch(`/api/coupons/validate?code=${encodeURIComponent(code)}`);
      if (res.ok) {
        const coupon = await res.json();
        if (coupon.discountType === 'percentage') {
          const amount = Math.round((cartSubtotal * coupon.discountValue) / 100);
          setDiscount(amount);
        } else {
          setDiscount(Math.min(coupon.discountValue, cartSubtotal));
        }
        setAppliedCoupon(coupon.code);
        setPromoCode(coupon.code);
        return true;
      } else {
        const err = await res.json();
        setError(err.error || "Invalid promo code.");
        setDiscount(0);
        setAppliedCoupon(null);
        return false;
      }
    } catch {
      setError("Failed to apply promo code.");
      setDiscount(0);
      setAppliedCoupon(null);
      return false;
    }
  }

  const submitCheckout = async () => {
    setIsProcessing(true)
    setError(null)

    if (!session?.user) {
      setError("You must be logged in to checkout. Please sign in.")
      setIsProcessing(false)
      return
    }

    if (cartItems.length === 0) {
      setError("Your bag is empty.")
      setIsProcessing(false)
      return
    }

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.")
      setIsProcessing(false)
      return
    }

    if (selectedAddressId === null) {
      if (!shippingAddress.firstName || !shippingAddress.lastName || !shippingAddress.address || !shippingAddress.city || !shippingAddress.pinCode) {
        setError("Please fill out all required shipping fields.")
        setIsProcessing(false)
        return
      }
    }

    if (!useSameForBilling) {
      if (!billingAddress.firstName || !billingAddress.lastName || !billingAddress.address || !billingAddress.city || !billingAddress.pinCode) {
        setError("Please fill out all required billing fields.")
        setIsProcessing(false)
        return
      }
    }

    const resolvedShipping =
      selectedAddressId !== null && selectedAddressId.startsWith('saved-')
        ? savedAddresses[parseInt(selectedAddressId.split('-')[1], 10)]
        : shippingAddress;

    const method = paymentMethod === 'cod' ? 'cod' : 'easebuzz';

    try {
      const res = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          discount,
          couponCode: appliedCoupon,
          paymentMethod: method,
          shippingAddress: resolvedShipping,
          country: (resolvedShipping as { country?: string } | undefined)?.country || 'IN',
          items: cartItems.map((item) => ({
            productId: item.productId,
            title: item.title,
            imageSrc: item.imageSrc,
            price: item.price,
            quantity: item.quantity,
            colorName: item.colorName,
            size: item.size,
            isPersonalized: item.isPersonalized || false,
            playerName: item.playerName || "",
            playerNumber: item.playerNumber || "",
            previewImageUrl: item.previewImageUrl || "",
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Checkout failed');
        setIsProcessing(false);
        return;
      }

      if (method === 'cod') {
        clearCart();
        router.push(data.payment?.redirectUrl || `/checkout/success?orderId=${data.displayId}`);
        return;
      }

      if (data.payment?.paymentUrl) {
        clearCart();
        window.location.href = data.payment.paymentUrl;
        return;
      }

      setError('Payment gateway did not return a redirect URL.');
    } catch {
      setError("An unexpected error occurred.")
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <CheckoutContext.Provider value={{
      email,
      setEmail,
      savedAddresses,
      selectedAddressId,
      setSelectedAddressId,
      shippingAddress,
      setShippingAddress,
      useSameForBilling,
      setUseSameForBilling,
      billingAddress,
      setBillingAddress,
      shippingMethod,
      setShippingMethod,
      paymentMethod,
      setPaymentMethod,
      promoCode,
      setPromoCode,
      walletBalance,
      applyWallet,
      setApplyWallet,
      rewardsPoints,
      applyRewards,
      setApplyRewards,
      isProcessing,
      error,
      submitCheckout,
      discount,
      appliedCoupon,
      applyPromoCode,
      serverQuote,
      refreshQuote,
    }}>
      {children}
    </CheckoutContext.Provider>
  )
}

export const useCheckout = () => {
  const context = useContext(CheckoutContext)
  if (context === undefined) {
    throw new Error("useCheckout must be used within a CheckoutProvider")
  }
  return context
}
