"use client"

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react"
import { useSession } from "next-auth/react"
import { CartItem, WishlistItem, MockCartService, NECTARAnalytics, type Product } from "@playr/nectar-core"
import {
  CANONICAL_CART_KEY,
  CANONICAL_WISHLIST_KEY,
  LEGACY_CART_KEY,
  parseStoredCart,
  parseStoredWishlist,
} from "@/lib/commerce-bridge"

/* eslint-disable no-unused-vars */
interface CommerceContextType {
  cartItems: CartItem[]
  wishlistItems: WishlistItem[]
  cartSubtotal: number
  isHydrated: boolean
  isCartDrawerOpen: boolean
  setIsCartDrawerOpen: (open: boolean) => void
  addToCart: (item: CartItem) => void
  removeFromCart: (id: string) => void
  updateCartQuantity: (id: string, qty: number) => void
  clearCart: () => void
  addToWishlist: (item: WishlistItem) => void
  removeFromWishlist: (productId: string) => void
  addAllWishlistToCart: () => void
}
/* eslint-enable no-unused-vars */

const CommerceContext = createContext<CommerceContextType | undefined>(undefined)

export function CommerceProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([])
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const syncing = useRef(false)

  useEffect(() => {
    try {
      const mergedCart = parseStoredCart(
        localStorage.getItem(CANONICAL_CART_KEY),
        localStorage.getItem(LEGACY_CART_KEY)
      )
      setCartItems(mergedCart)
      localStorage.setItem(CANONICAL_CART_KEY, JSON.stringify(mergedCart))
      if (localStorage.getItem(LEGACY_CART_KEY)) {
        localStorage.removeItem(LEGACY_CART_KEY)
      }

      const migratedWishlist = parseStoredWishlist(localStorage.getItem(CANONICAL_WISHLIST_KEY))
      setWishlistItems(migratedWishlist)
      localStorage.setItem(CANONICAL_WISHLIST_KEY, JSON.stringify(migratedWishlist))
    } catch (e) {
      console.error(e)
    }
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    localStorage.setItem(CANONICAL_CART_KEY, JSON.stringify(cartItems))
    localStorage.setItem(CANONICAL_WISHLIST_KEY, JSON.stringify(wishlistItems))
  }, [cartItems, wishlistItems, mounted])

  // Persist authenticated cart/wishlist to Supabase (guest remains localStorage).
  useEffect(() => {
    if (!mounted || status !== 'authenticated' || !session?.user) return
    if (syncing.current) return

    const run = async () => {
      syncing.current = true
      try {
        await fetch('/api/cart', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cartItems.map((i) => ({
              productId: i.productId,
              variantId: i.variantId,
              sku: (i as CartItem & { sku?: string }).sku,
              title: i.title,
              quantity: i.quantity,
              size: i.size,
            })),
          }),
        })

        // Merge server wishlist once on login
        const wishRes = await fetch('/api/wishlist')
        if (wishRes.ok) {
          const data = await wishRes.json()
          if (Array.isArray(data.items) && data.items.length) {
            setWishlistItems((prev) => {
              const map = new Map(prev.map((p) => [p.productId, p]))
              for (const item of data.items) {
                if (!map.has(item.productId)) {
                  map.set(item.productId, {
                    productId: item.productId,
                    title: item.title,
                    price: item.price,
                    imageSrc: item.imageSrc,
                  } as WishlistItem)
                }
              }
              return Array.from(map.values())
            })
          }
        }
      } catch {
        /* offline / unconfigured — local cart still works */
      } finally {
        syncing.current = false
      }
    }

    void run()
    // Intentionally sync when auth becomes ready or cart length changes significantly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, status, session?.user?.email, cartItems.length])

  const addToCart = useCallback((item: CartItem) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.id === item.id)
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + item.quantity } : i)
      }
      return [...prev, item]
    })
    setIsCartDrawerOpen(true)
    NECTARAnalytics.trackAddToCart(
      { id: item.productId, title: item.title, price: item.price, category: 'Apparel' } as Product,
      item.quantity
    )
  }, [])

  const removeFromCart = useCallback((id: string) => {
    setCartItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const updateCartQuantity = useCallback((id: string, qty: number) => {
    if (qty < 1) {
      setCartItems(prev => prev.filter(i => i.id !== id))
      return
    }
    setCartItems(prev => prev.map(i => i.id === id ? { ...i, quantity: qty } : i))
  }, [])

  const clearCart = useCallback(() => {
    setCartItems([])
    setIsCartDrawerOpen(false)
  }, [])

  const addToWishlist = useCallback((item: WishlistItem) => {
    setWishlistItems(prev => {
      if (prev.find(i => i.productId === item.productId)) return prev
      return [...prev, item]
    })
    if (status === 'authenticated') {
      void fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: item.productId }),
      })
    }
    NECTARAnalytics.trackWishlistEvent('add', { id: item.productId, title: item.title, price: item.price, category: 'Apparel' } as Product)
  }, [status])

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistItems(prev => {
      const item = prev.find(i => i.productId === productId)
      if (item) {
        NECTARAnalytics.trackWishlistEvent('remove', { id: item.productId, title: item.title, price: item.price, category: 'Apparel' } as Product)
      }
      return prev.filter(i => i.productId !== productId)
    })
    if (status === 'authenticated') {
      void fetch('/api/wishlist', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      })
    }
  }, [status])

  const addAllWishlistToCart = useCallback(() => {
    wishlistItems.forEach(item => {
      addToCart({
        id: `${item.productId}|One Size`,
        productId: item.productId,
        variantId: "One Size",
        title: item.title,
        price: item.price,
        imageSrc: item.imageSrc,
        colorName: "Default",
        size: "One Size",
        quantity: 1
      })
    })
    setIsCartDrawerOpen(true)
  }, [wishlistItems, addToCart])

  const cartSubtotal = MockCartService.calculateSubtotal(cartItems)

  return (
    <CommerceContext.Provider value={{
      cartItems,
      wishlistItems,
      cartSubtotal,
      isHydrated: mounted,
      isCartDrawerOpen,
      setIsCartDrawerOpen,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      addToWishlist,
      removeFromWishlist,
      addAllWishlistToCart
    }}>
      {children}
    </CommerceContext.Provider>
  )
}

export const useCommerce = () => {
  const context = useContext(CommerceContext)
  if (context === undefined) {
    throw new Error("useCommerce must be used within a CommerceProvider")
  }
  return context
}
