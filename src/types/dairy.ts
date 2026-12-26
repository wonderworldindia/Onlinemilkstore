export type Lang = 'hi' | 'en';
export type ThemeMode = 'blue-purple' | 'royal-blue' | 'light' | 'dark';
export type DairyTab = 'catalog' | 'images' | 'orders' | 'account' | 'admin' | 'prompts' | 'print';
export type DairyCategoryId = 'milk' | 'curd' | 'paneer' | 'ghee' | 'sweets';
export type DeliverySlotId = 'morning' | 'evening';

export interface ProductVariant {
  id: string;
  labelHi: string;
  labelEn: string;
  price: number;
  mrp?: number;
}

export interface DairyProduct {
  id: string;
  sku: string;
  category: DairyCategoryId;
  nameHi: string;
  nameEn: string;
  descHi: string;
  descEn: string;
  containerLabel: string;
  featured: boolean;
  inStock: boolean;
  enabled?: boolean;
  stockQty?: number;
  lowStockThreshold?: number;
  dailyStockLimit?: number;
  variants: ProductVariant[];
  imagePrompt: string;
  photoUrl?: string;
  customImage?: string;
  fallbackSvg: string;
}

export interface DairyCartItem {
  productId: string;
  variantId: string;
  qty: number;
}

export interface DairyHubState {
  version: string;
  products: DairyProduct[];
  lastUpdated: string;
}

export interface CategoryMeta {
  id: DairyCategoryId;
  labelHi: string;
  labelEn: string;
  shortHi: string;
  shortEn: string;
}

export interface ToastItem {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warn' | 'error';
}
