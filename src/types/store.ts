import { type Timestamp } from 'firebase/firestore';

export type ProductUnit = 'kg' | 'g' | 'litre' | 'ml' | 'packet' | 'piece' | 'dozen';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'ready_or_out'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'upi' | 'razorpay';
export type PaymentStatus = 'pending' | 'verified' | 'failed' | 'refunded';
export type FulfillmentType = 'delivery' | 'pickup';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  role: 'customer' | 'admin';
  status: 'active' | 'suspended';
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  addressLine: string;
  landmark?: string;
  pincode: string;
  isDefault: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  brand: string;
  description?: string;
  price: number;
  discountedPrice?: number;
  unit: ProductUnit;
  unitValue: string;
  stock: number;
  images: string[];
  tags?: string[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  isSample: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface CartEntry {
  productId: string;
  quantity: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | Date | string;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  unitLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  landmark?: string;
  pincode?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  status: OrderStatus;
  cancelReason?: string;
  notes?: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  isActive: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'promo' | 'system';
  read: boolean;
  orderId?: string;
  createdAt?: Timestamp | Date | string;
}

export type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface OpeningHoursMap {
  [day: string]: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  address: string;
  googleRating: number;
  googleReviewCount: number;
  policiesConfigured: boolean;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  minOrderAmount: number;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  codEnabled: boolean;
  upiEnabled: boolean;
  upiId?: string;
  razorpayEnabled: boolean;
  promoBannerText?: string;
  promoBannerActive: boolean;
  openingHours?: OpeningHoursMap;
  updatedAt?: Timestamp | Date | string;
}

export interface PaymentConfig {
  razorpayConfigured: boolean;
  razorpayKeyId: string | null;
  mode: 'test' | 'live' | 'unconfigured';
}

export type PageView =
  | 'home'
  | 'catalog'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'orders'
  | 'wishlist'
  | 'assistant'
  | 'account'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'admin';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export function getEffectivePrice(product: Pick<Product, 'price' | 'discountedPrice'>): number {
  if (
    typeof product.discountedPrice === 'number' &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price
  ) {
    return product.discountedPrice;
  }
  return product.price;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatTimestamp(value?: Timestamp | Date | string): string {
  if (!value) return 'Just now';
  let date: Date;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof (value as Timestamp).toDate === 'function') {
    date = (value as Timestamp).toDate();
  } else {
    return 'Just now';
  }
  if (Number.isNaN(date.getTime())) return 'Just now';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
