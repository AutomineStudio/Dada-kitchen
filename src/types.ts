export type AuthStep = 'LOGIN' | 'REGISTER' | 'AUTHENTICATED';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type UserRole = 'client' | 'dada' | 'traiteur' | 'driver' | 'admin';

export interface User {
  id?: string;
  docId?: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  deliveryAddress: string;
  lat?: number;
  lng?: number;
  isLoggedIn: boolean;
  avatar?: string;
  role?: UserRole;
  approvalStatus?: ApprovalStatus;
  reviewedAt?: number;
  reviewedBy?: string;
  createdAt?: number | string;
  updatedAt?: string;
  cuisineName?: string;
  specialty?: string;
  experienceYears?: number;
  bio?: string;
  dadaId?: string;
  favorites?: string[];
  motorcycleRegistration?: string;
  nationalId?: string;
  vehicleType?: string;
  isOnline?: boolean;
  driverRating?: number;
  deliveriesCount?: number;
}

export interface Address {
  id: string;
  name: string;
  city: string;
  district: string;
  fullAddress: string;
  isDefault?: boolean;
  hasSpecialInstructions?: boolean;
  specialInstructions?: string;
  type: 'home' | 'work' | 'family' | 'other';
  lat?: number;
  lng?: number;
}

export interface Dada {
  id: string;
  ownerUid?: string;
  name: string;
  type: 'dada' | 'traiteur';
  rating: number;
  reviewCount: number;
  experienceYears: number;
  avatar: string;
  bio: string;
  specialty: string;
  location: string;
  lat?: number;
  lng?: number;
  heroImage?: string;
  isActive?: boolean;
  approvalStatus?: ApprovalStatus;
  reviewedAt?: number;
  reviewedBy?: string;
  phone?: string;
  email?: string;
}

export interface AdminPartnerRecord {
  key: string;
  userDocId?: string;
  kitchenDocId?: string;
  uid?: string;
  role: 'dada' | 'traiteur' | 'driver';
  fullName: string;
  cuisineName?: string;
  specialty?: string;
  experienceYears?: number;
  bio?: string;
  email: string;
  phone: string;
  city: string;
  deliveryAddress?: string;
  lat?: number;
  lng?: number;
  avatar?: string;
  nationalId?: string;
  motorcycleRegistration?: string;
  approvalStatus: ApprovalStatus;
  isActive?: boolean;
  reviewedAt?: number;
  reviewedBy?: string;
  createdAt?: number | string;
  updatedAt?: string;
}

export interface MenuItem {
  id: string;
  dadaId: string;
  name: string;
  category: string;
  subtitle: string;
  description: string;
  price: number;
  remainingCount?: number;
  image: string;
  day?: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi';
}

export interface CartItem {
  id: string;
  menuItem: MenuItem;
  dadaName: string;
  deliverySlot: string;
  deliveryDate?: string;
  quantity: number;
  specialInstructions?: string;
}

export interface Order {
  id: string;
  date: string;
  deliverySlot: string;
  items: CartItem[];
  totalPrice: number;
  status: 'CONFIRMED' | 'DELIVERED' | 'CANCELLED';
  dadaName: string;
  dadaAvatar: string;
  dadaId?: string;
  dadaAddress?: string;
  dadaPhone?: string;
  type?: 'dada' | 'traiteur';
  rated?: boolean;
  userRating?: number;
  userComment?: string;
  isValidated?: boolean;
  isAccepted?: boolean;
  isReadyForDelivery?: boolean;
  readyForDeliveryAt?: number;
  isRejected?: boolean;
  rejectionMessage?: string;
  cancelledByKitchen?: boolean;
  clientNotifiedOfCancellation?: boolean;
  isArchived?: boolean;
  createdAt?: number;
  userId?: string;
  customerName?: string;
  customerPhone?: string;
  clientName?: string;
  clientPhone?: string;
  deliveryAddress?: string;
  deliveredAt?: number;
  needsClientRating?: boolean;
  driverId?: string;
  driverPhone?: string;
  driverName?: string;
  deliveredByDriverId?: string;
  deliveredByDriverName?: string;
}

export interface Review {
  id: string;
  dadaId: string;
  dadaName: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  date: string;
  orderId?: string;
  dishName?: string;
}

export type ActiveTab = 'DADAS' | 'TRAITEURS' | 'ORDERS' | 'PROFILE' | 'MENU';
