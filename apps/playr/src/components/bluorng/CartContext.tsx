/* eslint-disable no-unused-vars */
'use client';

import { createContext, useContext, useMemo, useState, useCallback, ReactNode } from 'react';
import { BluorngProduct } from '@/lib/bluorng-data';
import { useCommerce } from '@/components/commerce/CommerceProvider';
import {
  bluorngToCartItem,
  bluorngToWishlistItem,
  cartItemToLine,
  wishlistItemToBluorng,
} from '@/lib/commerce-bridge';

export interface CartLineItem {
  key: string;
  product: BluorngProduct;
  size: string;
  qty: number;
}

interface CartContextType {
  items: CartLineItem[];
  count: number;
  total: number;
  open: boolean;
  setOpen(open: boolean): void;
  addItem(product: BluorngProduct, size?: string, qty?: number): void;
  updateQty(key: string, delta: number): void;
  removeItem(key: string): void;
  toast: string;
  showToast(msg: string): void;

  wishlist: BluorngProduct[];
  wishlistCount: number;
  toggleWishlist(product: BluorngProduct): void;
  isInWishlist(handle: string): boolean;
  removeFromWishlist(handle: string): void;
  addAllWishlistToCart(): void;
}

const CartCtx = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const {
    cartItems,
    wishlistItems,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    addToWishlist,
    removeFromWishlist: removeCommerceWishlist,
  } = useCommerce();

  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  }, []);

  const addItem = useCallback((product: BluorngProduct, size: string = 'M', qtyAdd: number = 1) => {
    addToCart(bluorngToCartItem(product, size, qtyAdd));
  }, [addToCart]);

  const updateQty = useCallback((key: string, delta: number) => {
    const line = cartItems.find((item) => item.id === key);
    if (!line) return;
    const nextQty = line.quantity + delta;
    if (nextQty < 1) {
      removeFromCart(key);
      return;
    }
    updateCartQuantity(key, nextQty);
  }, [cartItems, removeFromCart, updateCartQuantity]);

  const removeItem = useCallback((key: string) => {
    removeFromCart(key);
  }, [removeFromCart]);

  const toggleWishlist = useCallback((product: BluorngProduct) => {
    const exists = wishlistItems.some((item) => item.productId === product.handle);
    if (exists) {
      removeCommerceWishlist(product.handle);
      showToast('Removed from wishlist');
      return;
    }
    addToWishlist(bluorngToWishlistItem(product));
    showToast('Saved to wishlist');
  }, [wishlistItems, addToWishlist, removeCommerceWishlist, showToast]);

  const isInWishlist = useCallback((handle: string) => {
    return wishlistItems.some((item) => item.productId === handle);
  }, [wishlistItems]);

  const removeFromWishlist = useCallback((handle: string) => {
    removeCommerceWishlist(handle);
    showToast('Removed from wishlist');
  }, [removeCommerceWishlist, showToast]);

  const addAllWishlistToCart = useCallback(() => {
    wishlistItems.forEach((item) => {
      addToCart({
        id: `${item.productId}|One Size`,
        productId: item.productId,
        variantId: 'One Size',
        title: item.title,
        price: item.price,
        imageSrc: item.imageSrc,
        colorName: 'Default',
        size: 'One Size',
        quantity: 1,
      });
    });
    showToast('All items added to bag!');
  }, [wishlistItems, addToCart, showToast]);

  const value = useMemo(() => {
    const items = cartItems.map(cartItemToLine);
    const wishlist = wishlistItems.map(wishlistItemToBluorng);
    const count = items.reduce((n, i) => n + i.qty, 0);
    const total = items.reduce((n, i) => n + i.qty * i.product.price, 0);

    return {
      items,
      count,
      total,
      open: isCartDrawerOpen,
      setOpen: setIsCartDrawerOpen,
      addItem,
      updateQty,
      removeItem,
      toast,
      showToast,
      wishlist,
      wishlistCount: wishlist.length,
      toggleWishlist,
      isInWishlist,
      removeFromWishlist,
      addAllWishlistToCart,
    };
  }, [
    cartItems,
    wishlistItems,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    addItem,
    updateQty,
    removeItem,
    toast,
    showToast,
    toggleWishlist,
    isInWishlist,
    removeFromWishlist,
    addAllWishlistToCart,
  ]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
