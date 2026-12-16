export type UserRole = 'buyer' | 'seller' | 'transporter' | 'service_provider' | 'business'

export interface Profile {
  id: string
  full_name: string | null
  email: string
  phone: string | null
  country: string
  city: string | null
  avatar_url: string | null
  roles: UserRole[]
  is_verified: boolean
  business_verified: boolean
  reputation_score: number | null
  created_at: string
}

export interface Listing {
  id: string
  user_id: string
  title: string
  description: string | null
  category: string
  price: number | null
  currency: string
  unit: string | null
  quantity: string | null
  country: string
  city: string | null
  status: 'draft' | 'active' | 'sold' | 'archived'
  images: string[]
  created_at: string
  profiles?: Profile
}

export interface WantedRequest {
  id: string
  user_id: string
  title: string
  description: string | null
  category: string
  budget: string | null
  quantity: string | null
  country: string
  city: string | null
  timeframe: string | null
  status: 'open' | 'filled' | 'closed'
  offers_count?: number
  created_at: string
}

export interface Transaction {
  id: string
  reference: string
  listing_id: string | null
  buyer_id: string
  seller_id: string
  amount: number
  currency: string
  status: 'pending' | 'awaiting_payment' | 'paid' | 'in_transit' | 'completed' | 'disputed' | 'cancelled'
  created_at: string
  updated_at: string
}

export interface Offer {
  id: string
  wanted_id: string
  from_user_id: string
  amount: number | null
  currency: string
  message: string | null
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn'
  created_at: string
}
