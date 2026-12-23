export interface WalletTransaction {
  id: string;
  date: string;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
}

export interface WalletState {
  balance: number;
  currency: string;
  transactions: WalletTransaction[];
}

export interface RewardsTransaction {
  id: string;
  date: string;
  points: number;
  type: 'earned' | 'redeemed' | 'expired';
  description: string;
}

export interface RewardsState {
  points: number;
  tier: 'bronze' | 'silver' | 'gold' | 'elite';
  nextTierPoints: number;
  transactions: RewardsTransaction[];
}
