"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { CartItem, WishlistItem, MockCartService, NECTARAnalytics } from "@playr/nectar-core"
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
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([])
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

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
      { id: item.productId, title: item.title, price: item.price, category: 'Apparel' } as any,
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
    NECTARAnalytics.trackWishlistEvent('add', { id: item.productId, title: item.title, price: item.price, category: 'Apparel' } as any)
  }, [])

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistItems(prev => {
      const item = prev.find(i => i.productId === productId)
      if (item) {
        NECTARAnalytics.trackWishlistEvent('remove', { id: item.productId, title: item.title, price: item.price, category: 'Apparel' } as any)
      }
      return prev.filter(i => i.productId !== productId)
    })
  }, [])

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
