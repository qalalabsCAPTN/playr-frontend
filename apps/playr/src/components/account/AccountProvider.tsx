"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import {
  UserProfile,
  Order,
  WalletState,
  RewardsState,
  identityAdapter,
  type XPState,
} from "@playr/nectar-core"
import { useCommerce } from "@/components/commerce/CommerceProvider"

interface AccountContextType {
  profile: UserProfile | null;
  orders: Order[];
  wallet: WalletState | null;
  rewards: RewardsState | null;
  xpState: XPState | null;
  loyaltyError: string | null;
  loyaltySource: 'nectar' | 'unavailable' | null;
  isLoading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
}

const AccountContext = createContext<AccountContextType | undefined>(undefined)

const DEMO_WISHLIST = [
  {
    productId: "prod_pro_tee",
    title: "Pro Training Tee",
    price: 1299,
    imageSrc: "https://lh3.googleusercontent.com/aida-public/AB6AXuBQgn4RT5qaIGU-406eP9WRJHcCBy-t_nPVirj9buuKofJtj0y8fzNQJpDAdv9M-LqlOCGWqYWRwylnFuEGqje0FDTIJmuEOUx_UXIFbkeFzXRmiRfP9IQ9gtrxf-DLbNNqyPIlcA3iPI2H0jnEDvl1ZHj0NCw29MJ0XrCVULpb_ZMzAx6s69UdWHsXUWqV74kIFpwqpoZ-eTUP9SqtWHVOi8EW4-rZbcioiXJWUfLq7pAukB8hoJvvrPUUjUfcIX9QUa_fh6GmqE0",
    category: "Men"
  },
  {
    productId: "prod_csk_jersey",
    title: "CSK Match Jersey 2026",
    price: 1799,
    imageSrc: "https://lh3.googleusercontent.com/aida-public/AB6AXuBh3ZMCBCd_Uj0ifR9UADSnepsSwxo-06o4Vbn28EjxTL2-fJMAUUc-Nt0mHP1DLbZj944R9QOdUknhY371dNaRQ3_FxVInE2O0yb59bpGyEV0Nle3tsJM5UJhRrv3QBlLdMpodxVFFszrKW77WoN49kdy5VVstlMP02A093vbCzrj-385NRyVWmmIdoLNdyspeObPc4MgMhmsKDpFlAe4zbHwaaFVfGziKFjGcVE4Ba_NYi7OHZIhEeeFtCjwisNkqwCAoheH4rPA",
    category: "Club"
  }
]

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const { isHydrated, wishlistItems, addToWishlist } = useCommerce()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [wallet, setWallet] = useState<WalletState | null>(null)
  const [rewards, setRewards] = useState<RewardsState | null>(null)
  const [xpState, setXpState] = useState<XPState | null>(null)
  const [loyaltyError, setLoyaltyError] = useState<string | null>(null)
  const [loyaltySource, setLoyaltySource] = useState<'nectar' | 'unavailable' | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refreshData = async () => {
    if (status === "loading") return;

    if (!session?.user) {
      setProfile(null)
      setOrders([])
      setWallet(null)
      setRewards(null)
      setXpState(null)
      setLoyaltyError(null)
      setLoyaltySource(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)
    setLoyaltyError(null)
    try {
      const userId = (session.user as { id?: string }).id;
      if (!userId) {
        setProfile(null)
        setOrders([])
        setWallet(null)
        setRewards(null)
        setXpState(null)
        setLoyaltySource(null)
        setLoyaltyError('Missing session identity.')
        setIsLoading(false)
        return
      }
      const [prof, ords] = await Promise.all([
        identityAdapter.getProfile(userId),
        identityAdapter.getOrders(userId),
      ])
      setProfile(prof)
      setOrders(ords)

      setWallet(null)
      setRewards(null)
      setXpState(null)
      setLoyaltySource(null)

      try {
        const [walletRes, xpRes] = await Promise.all([
          fetch("/api/nectar/wallet", { credentials: "include", cache: "no-store" }),
          fetch("/api/nectar/xp", { credentials: "include", cache: "no-store" }),
        ])

        if (!walletRes.ok) {
          setLoyaltyError(
            walletRes.status === 401
              ? "Sign in to view NECTAR loyalty."
              : "Could not load wallet from NECTAR."
          )
        } else {
          const w = (await walletRes.json()) as {
            balance?: number;
            source?: 'nectar' | 'unavailable';
          }
          if (w.source === 'nectar') {
            const balance = Number(w.balance ?? 0)
            const now = new Date().toISOString()
            setWallet({
              balance,
              currency: "INR",
              updatedAt: now,
            } as unknown as WalletState)
            setRewards({
              points: balance,
              updatedAt: now,
            } as unknown as RewardsState)
            setLoyaltySource('nectar')
          } else {
            setLoyaltyError('NECTAR loyalty is temporarily unavailable.')
            setLoyaltySource('unavailable')
          }
        }

        if (xpRes.ok) {
          const x = (await xpRes.json()) as {
            totalXP?: number;
            totalXp?: number;
            level?: number;
            currentTier?: { id: string; name: string };
            nextTier?: { id: string; name: string } | null;
            xpToNextTier?: number | null;
            progressPercent?: number;
            source?: 'nectar' | 'unavailable';
          }
          if (x.source === 'nectar') {
            setXpState({
              userId,
              totalXp: Number(x.totalXP ?? x.totalXp ?? 0),
              level: Number(x.level ?? 1),
              currentTier: x.currentTier ?? { id: "bronze", name: "bronze" },
              nextTier: x.nextTier ?? undefined,
              xpToNextTier: x.xpToNextTier ?? undefined,
              progressPercent: x.progressPercent ?? 0,
            } as unknown as XPState)
          } else if (!loyaltyError) {
            setLoyaltyError('NECTAR XP is temporarily unavailable.')
          }
        } else if (!loyaltyError) {
          setLoyaltyError('Could not load XP from NECTAR.')
        }
      } catch (loyaltyErr) {
        console.warn("Account loyalty load failed", loyaltyErr)
        setLoyaltyError('NECTAR loyalty is temporarily unavailable.')
      }
    } catch (err) {
      setError("Failed to load account data")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    refreshData()

    if (session?.user?.email === "demo@playr.in") {
      try {
        if (isHydrated && wishlistItems.length === 0) {
          DEMO_WISHLIST.forEach((item) => addToWishlist(item))
        }

        const storedRecentlyViewed = localStorage.getItem("recently_viewed")
        if (!storedRecentlyViewed || JSON.parse(storedRecentlyViewed).length === 0) {
          const demoRecentlyViewed = ["pro-training-tee", "csk-match-jersey", "performance-shorts"]
          localStorage.setItem("recently_viewed", JSON.stringify(demoRecentlyViewed))
        }
      } catch (e) {
        console.error("Failed to seed localStorage for demo user", e)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, status, isHydrated, addToWishlist])

  return (
    <AccountContext.Provider value={{
      profile,
      orders,
      wallet,
      rewards,
      xpState,
      loyaltyError,
      loyaltySource,
      isLoading,
      error,
      refreshData
    }}>
      {children}
    </AccountContext.Provider>
  )
}

export const useAccount = () => {
  const context = useContext(AccountContext)
  if (context === undefined) {
    throw new Error("useAccount must be used within an AccountProvider")
  }
  return context
}
