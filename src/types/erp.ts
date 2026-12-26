import { DairyCategoryId } from './dairy';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'upi_record';
export type PaymentStatus = 'pending' | 'recorded' | 'verified';

export interface OrderItem {
  productId: string;
  sku: string;
  nameHi: string;
  nameEn: string;
  variantId: string;
  variantLabel: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string;
  by: string;
  note?: string;
}

export interface CloudOrder {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  deliveryArea: string;
  deliveryDate: string;
  deliverySlotId: string;
  deliverySlotLabel?: string;
  note?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  status: OrderStatus;
  assignedDeliveryName?: string;
  assignedDeliveryPhone?: string;
  statusHistory: OrderStatusEvent[];
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso?: string;
}

export interface CloudProductMeta {
  stockQty: number;
  lowStockThreshold: number;
  dailyStockLimit: number;
  enabled: boolean;
}

export interface CustomerRecord {
  uid: string;
  name: string;
  phone: string;
  email?: string;
  defaultAddress?: string;
  defaultArea?: string;
  totalOrders: number;
  totalSpent: number;
  deletionRequested: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: 'customer' | 'delivery';
  emailVerified?: boolean;
  deletionRequested?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  area: string;
  landmark?: string;
  isDefault: boolean;
  createdAt?: unknown;
}

export interface FavoriteRecord {
  productId: string;
  sku: string;
  createdAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'manager' | 'staff';
  active: boolean;
  grantedBy: string;
  grantedAt?: unknown;
}

export interface InventoryRecord {
  productId: string;
  sku: string;
  nameEn: string;
  currentStock: number;
  dailyLimit: number;
  lowStockThreshold: number;
  lastReason?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  method: PaymentMethod;
  amount: number;
  referenceNote?: string;
  status: 'pending' | 'recorded' | 'verified' | 'refunded';
  recordedBy: string;
  recordedAt?: unknown;
  updatedAt?: unknown;
}

export interface DeliverySlotConfig {
  id: string;
  labelHi: string;
  labelEn: string;
  windowText: string;
  areas: string[];
  charge: number;
  freeAbove: number;
  capacity: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface CouponConfig {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  maxDiscount: number;
  active: boolean;
  labelHi: string;
  labelEn: string;
}

export interface StoreSettingsConfig {
  storeNameHi: string;
  storeNameEn: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappPrimary: string;
  addressHi?: string;
  addressEn?: string;
  upiId?: string;
  defaultDeliveryCharge: number;
  freeDeliveryAbove: number;
  coupons: CouponConfig[];
  onlinePaymentsEnabled: false;
  updatedAt?: unknown;
}

export interface SecuritySettingsConfig {
  pinEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ActivityLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: unknown;
}

export interface DeletionRequestRecord {
  id: string;
  userId: string;
  email: string;
  reason?: string;
  status: 'pending' | 'reviewed' | 'completed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryDoc {
  id: DairyCategoryId;
  labelHi: string;
  labelEn: string;
  shortHi: string;
  shortEn: string;
  sortOrder: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface OfflinePendingOrder {
  localId: string;
  createdAt: string;
  payload: Omit<CloudOrder, 'createdAt' | 'updatedAt'>;
}

export interface OrderAnalyticsSummary {
  totalOrders: number;
  todayOrders: number;
  todaySales: number;
  monthlySales: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  bestSellers: { sku: string; nameEn: string; nameHi: string; qtySold: number; revenue: number }[];
}
