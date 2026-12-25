export type Lang = 'hi' | 'en';
export type ThemeId = 'royal-blue' | 'royal-purple' | 'light' | 'dark';
export type TabId = 'catalog' | 'orders' | 'khata' | 'qr' | 'pos' | 'admin';
export type ProductCategory = 'dairy' | 'sweets' | 'drinks' | 'ghee';
export type PaymentMode = 'cash' | 'upi' | 'split';
export type DeliveryStatus = 0 | 1 | 2; // 0=Absent, 1=Delivered 1L, 2=Double 2L
export type StockState = 'in' | 'low' | 'out';

export interface Product {
  id: string;
  sku: string;
  category: ProductCategory;
  nameHi: string;
  nameEn: string;
  descHi: string;
  descEn: string;
  unitHi: string;
  unitEn: string;
  price: number;
  stock: number;
  lowStockThreshold: number;
  batchCode: string;
  expiryDate: string;
  photoUrl?: string;
  fallbackSvg: string;
  voiceKeywords: string[];
  featured?: boolean;
}

export interface ComboDeal {
  id: string;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  productIds: { id: string; qty: number }[];
  originalPrice: number;
  comboPrice: number;
  badgeHi: string;
  badgeEn: string;
}

export interface CartItem {
  productId: string;
  qty: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliverySlot: string;
  note: string;
  items: { productId: string; nameHi: string; nameEn: string; unitPrice: number; qty: number }[];
  total: number;
  status: 'pending' | 'confirmed' | 'delivered';
}

export interface KhataCustomer {
  id: string;
  name: string;
  phone: string;
  address: string;
  defaultLiters: 1 | 2;
  ratePerLiter: number;
  /** Map of YYYY-MM -> { "1": 1, "2": 2, "3": 0, ... } */
  calendar: Record<string, Record<string, DeliveryStatus>>;
  paidMonths: string[];
}

export interface PosBillItem {
  productId: string;
  sku: string;
  nameHi: string;
  nameEn: string;
  unitPrice: number;
  qty: number;
}

export interface PosBill {
  id: string;
  billNo: string;
  createdAt: string;
  dateKey: string; // YYYY-MM-DD
  customerName: string;
  customerPhone?: string;
  items: PosBillItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMode: PaymentMode;
  cashAmount: number;
  upiAmount: number;
}

export interface ExpenseRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD
  category: string;
  title: string;
  amount: number;
}

export interface LoyaltyMember {
  id: string;
  name: string;
  phone: string;
  points: number;
  totalSpent: number;
  joinedAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  phone: string;
  dailyWage: number;
  attendance: Record<string, 'present' | 'half' | 'absent'>; // dateKey -> status
}

export interface StoreSettings {
  pin: string;
  upiId: string;
  upiPayee: string;
  receiptWidth: '58' | '80';
  autoBackupEnabled: boolean;
  lastBackupAt: string | null;
}

export interface AppDataState {
  version: string;
  products: Product[];
  orders: OrderRecord[];
  khataCustomers: KhataCustomer[];
  posBills: PosBill[];
  expenses: ExpenseRecord[];
  loyaltyMembers: LoyaltyMember[];
  staff: StaffMember[];
  settings: StoreSettings;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warn' | 'error';
}
