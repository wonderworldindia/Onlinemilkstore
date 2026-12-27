import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CloudUpload,
  Download,
  FileSpreadsheet,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BRAND_INFO, DAIRY_CATEGORIES } from '../data/dairyCatalog';
import {
  deleteCloudProduct,
  fetchSecurityPinConfig,
  grantAdminRole,
  saveDeliverySlot,
  saveSecurityPinConfig,
  saveStoreSettings,
  seedCloudCatalogFromLocal,
  subscribeActivityLogsAdmin,
  subscribeAdminsList,
  subscribeAllOrdersAdmin,
  subscribeCustomersAdmin,
  subscribeDeletionRequestsAdmin,
  subscribePaymentsAdmin,
  updateDeletionRequestStatus,
  updateOrderAdmin,
  upsertCloudProduct,
} from '../services/firestoreErp';
import { DairyCategoryId, DairyHubState, DairyProduct, Lang } from '../types/dairy';
import {
  ActivityLogEntry,
  AdminRecord,
  CloudOrder,
  CouponConfig,
  CustomerRecord,
  DeletionRequestRecord,
  DeliverySlotConfig,
  OrderStatus,
  PaymentRecord,
  StoreSettingsConfig,
} from '../types/erp';
import { downloadTextFile, formatINR } from '../utils/dairyHub';
import {
  buildCustomersCsv,
  buildDeliveryReportCsv,
  buildErpBackupJson,
  buildOrdersCsv,
  buildOrderWhatsAppMessageUrl,
  buildSalesReportCsv,
  buildStockReportCsv,
  computeOrderAnalytics,
  DEFAULT_DELIVERY_SLOTS,
  DEFAULT_STORE_SETTINGS,
  formatWhatsappDisplay,
  hashConveniencePin,
  isSafeImageUrl,
  normalizeWhatsappNumber,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_META,
  parseOrderDateIso,
  resolveActiveWhatsapp,
} from '../utils/erp';
import {
  deductStockForOrderIdempotent,
  InventoryLedgerState,
  restoreStockForCancelledOrderIdempotent,
} from '../utils/inventory';
import { AuthGatePanel } from './AuthGatePanel';
import { InventoryExpiryPanel } from './InventoryExpiryPanel';

interface AdminErpViewProps {
  lang: Lang;
  state: DairyHubState;
  deliverySlots: DeliverySlotConfig[];
  storeSettings: StoreSettingsConfig | Omit<StoreSettingsConfig, 'updatedAt'>;
  inventoryLedger: InventoryLedgerState;
  onUpdateInventoryLedger: (next: InventoryLedgerState) => void;
  onUpdateVariantPrice: (productId: string, variantId: string, price: number) => void;
  onToggleStock: (productId: string) => void;
  onToggleFeatured: (productId: string) => void;
  onAddProductLocal: (product: DairyProduct) => { ok: boolean; error?: string };
  onDeleteProductLocal: (productId: string) => void;
  onOpenAssetModal: (product: DairyProduct) => void;
  onOpenPrintView: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

type AdminSection =
  | 'overview'
  | 'orders'
  | 'products'
  | 'delivery'
  | 'customers'
  | 'reports'
  | 'security';

export const AdminErpView: React.FC<AdminErpViewProps> = ({
  lang,
  state,
  deliverySlots,
  storeSettings,
  inventoryLedger,
  onUpdateInventoryLedger,
  onUpdateVariantPrice,
  onToggleStock,
  onToggleFeatured,
  onAddProductLocal,
  onDeleteProductLocal,
  onOpenAssetModal,
  onOpenPrintView,
  onNotify,
}) => {
  const { user, isAdmin, isBootstrapAdmin, loading, logout, refreshProfile } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [orders, setOrders] = useState<CloudOrder[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [deletionReqs, setDeletionReqs] = useState<DeletionRequestRecord[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [confirmSeedOpen, setConfirmSeedOpen] = useState(false);

  // Convenience PIN Lock (secondary layer AFTER Firebase Auth!)
  const [pinEnabled, setPinEnabled] = useState(false);
  const [pinHash, setPinHash] = useState('');
  const [pinSalt, setPinSalt] = useState('');
  const [pinUnlocked, setPinUnlocked] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');

  // Filters & modals
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [invoiceOrder, setInvoiceOrder] = useState<CloudOrder | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DairyProduct | null>(null);
  const [reportMode, setReportMode] = useState<'daily' | 'monthly' | 'stock' | 'customers' | 'orders' | 'delivery'>('daily');

  // Add Product form
  const [pSku, setPSku] = useState('');
  const [pCat, setPCat] = useState<DairyCategoryId>('milk');
  const [pNameHi, setPNameHi] = useState('');
  const [pNameEn, setPNameEn] = useState('');
  const [pPrice, setPPrice] = useState('60');
  const [pUnit, setPUnit] = useState('1 L');
  const [pStock, setPStock] = useState('25');
  const [pLow, setPLow] = useState('5');
  const [pLimit, setPLimit] = useState('60');
  const [pPhotoUrl, setPPhotoUrl] = useState('');

  // Store Settings & Coupon form
  const [draftFee, setDraftFee] = useState(String(storeSettings.defaultDeliveryCharge ?? 20));
  const [draftFreeAbove, setDraftFreeAbove] = useState(String(storeSettings.freeDeliveryAbove ?? 399));
  const [draftUpi, setDraftUpi] = useState(storeSettings.upiId || '8273591522@ybl');
  const [draftWhatsapp, setDraftWhatsapp] = useState(
    resolveActiveWhatsapp(storeSettings.whatsappPrimary, BRAND_INFO.whatsapp)
  );
  const [draftCoupons, setDraftCoupons] = useState<CouponConfig[]>(storeSettings.coupons || DEFAULT_STORE_SETTINGS.coupons);
  const [cCode, setCCode] = useState('');
  const [cVal, setCVal] = useState('25');
  const [cMin, setCMin] = useState('300');

  useEffect(() => {
    setDraftFee(String(storeSettings.defaultDeliveryCharge ?? 20));
    setDraftFreeAbove(String(storeSettings.freeDeliveryAbove ?? 399));
    setDraftUpi(storeSettings.upiId || '8273591522@ybl');
    setDraftWhatsapp(resolveActiveWhatsapp(storeSettings.whatsappPrimary, BRAND_INFO.whatsapp));
    setDraftCoupons(storeSettings.coupons || DEFAULT_STORE_SETTINGS.coupons);
  }, [storeSettings]);

  // Slot editor
  const [slotAreasText, setSlotAreasText] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState(deliverySlots[0]?.id || 'morning-early');

  // Grant Admin form (Bootstrap owner only)
  const [grantUid, setGrantUid] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantName, setGrantName] = useState('');

  useEffect(() => {
    if (!user || !isAdmin) return;
    const unsubs = [
      subscribeAllOrdersAdmin(setOrders),
      subscribeCustomersAdmin(setCustomers),
      subscribePaymentsAdmin(setPayments),
      subscribeActivityLogsAdmin(setLogs),
      subscribeDeletionRequestsAdmin(setDeletionReqs),
      subscribeAdminsList(setAdmins),
    ];
    fetchSecurityPinConfig().then((cfg) => {
      if (cfg && cfg.pinEnabled && cfg.pinHash && cfg.pinSalt) {
        setPinEnabled(true);
        setPinHash(cfg.pinHash);
        setPinSalt(cfg.pinSalt);
        setPinUnlocked(false);
      } else {
        setPinEnabled(false);
        setPinUnlocked(true);
      }
    });
    return () => unsubs.forEach((u) => u());
  }, [user, isAdmin]);

  const analytics = useMemo(() => computeOrderAnalytics(orders), [orders]);
  const lowStockProducts = useMemo(
    () =>
      state.products.filter(
        (p) =>
          !p.inStock ||
          (typeof p.stockQty === 'number' && p.stockQty <= (p.lowStockThreshold ?? 5))
      ),
    [state.products]
  );

  const filteredOrders = useMemo(
    () => (orderStatusFilter === 'all' ? orders : orders.filter((o) => o.status === orderStatusFilter)),
    [orders, orderStatusFilter]
  );

  if (loading) {
    return (
      <div className="ak-card rounded-2xl p-10 text-center text-sm text-[var(--ak-ink-muted)]">
        {lang === 'hi' ? 'सुरक्षा सत्यापन चल रहा है...' : 'Verifying administrator session...'}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-4">
        <AuthGatePanel lang={lang} mode="admin" onNotify={onNotify} />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="ak-card max-w-md mx-auto rounded-2xl p-7 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--ak-bad-soft)] text-[var(--ak-bad)] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="font-display text-lg font-bold text-[var(--ak-ink)]">
          {lang === 'hi' ? 'पहुँच अस्वीकृत (Unauthorized)' : 'Admin Access Denied'}
        </h2>
        <p className="text-xs text-[var(--ak-ink-muted)] leading-relaxed">
          {lang === 'hi'
            ? `${user.email} के पास एडमिन अनुमति नहीं है। केवल अधिकृत एडमिन खाते ही ERP डेटा देख सकते हैं।`
            : `${user.email} is not authorized as an administrator. Only verified accounts in the admins registry can access store ERP records.`}
        </p>
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => refreshProfile()}
            className="rounded-xl border border-[var(--ak-border)] px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Re-check Role
          </button>
          <button
            type="button"
            onClick={logout}
            className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Secondary Convenience PIN Gate (ONLY shown after full Firebase Admin RBAC verification)
  if (pinEnabled && !pinUnlocked) {
    const handleUnlock = async (e: React.FormEvent) => {
      e.preventDefault();
      const { hash } = await hashConveniencePin(pinInput.trim(), pinSalt);
      if (hash === pinHash) {
        setPinUnlocked(true);
        setPinInput('');
        onNotify(lang === 'hi' ? 'अतिरिक्त PIN लॉक खुला' : 'Convenience PIN unlocked', 'success');
      } else {
        onNotify(lang === 'hi' ? 'गलत PIN' : 'Incorrect PIN', 'error');
      }
    };
    return (
      <form onSubmit={handleUnlock} className="ak-card max-w-sm mx-auto rounded-2xl p-6 text-center space-y-4">
        <Lock className="w-8 h-8 mx-auto text-[var(--ak-brand)]" />
        <h2 className="font-display text-lg font-bold">
          {lang === 'hi' ? 'अतिरिक्त एडमिन PIN लॉक' : 'Extra Convenience PIN Lock'}
        </h2>
        <p className="text-xs text-[var(--ak-ink-muted)]">
          {lang === 'hi'
            ? 'आप Firebase से सत्यापित हैं। त्वरित एक्सेस हेतु 4-अंक PIN दर्ज करें।'
            : 'Firebase admin session verified. Enter your optional 4-digit convenience PIN to continue.'}
        </p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          placeholder="••••"
          className="ak-input w-full text-center tracking-widest text-lg font-mono-num rounded-xl py-2.5"
        />
        <button type="submit" className="ak-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer">
          Unlock ERP
        </button>
      </form>
    );
  }

  const actor = { uid: user.uid, email: user.email || 'admin' };
  const effectiveSlots = deliverySlots.length > 0 ? deliverySlots : (DEFAULT_DELIVERY_SLOTS as DeliverySlotConfig[]);
  const activeWhatsapp = resolveActiveWhatsapp(storeSettings.whatsappPrimary, BRAND_INFO.whatsapp);
  const activeWhatsappDisplay = formatWhatsappDisplay(activeWhatsapp);

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      const res = await seedCloudCatalogFromLocal(state.products, actor);
      onNotify(
        lang === 'hi'
          ? `${res.seededProducts} उत्पाद, श्रेणियाँ व स्लॉट Firestore में सिंक हो गए!`
          : `Synced ${res.seededProducts} products, categories, slots, and store settings to Firestore.`,
        'success'
      );
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const sku = pSku.trim().toUpperCase();
    const price = Number(pPrice);
    if (!sku || !pNameEn.trim() || !pNameHi.trim() || !Number.isFinite(price) || price <= 0) {
      onNotify('Enter valid SKU, Hindi name, English name, and positive price.', 'warn');
      return;
    }
    if (pPhotoUrl.trim() && !isSafeImageUrl(pPhotoUrl.trim())) {
      onNotify('Image URL must be https://, http://, or /src/assets/ (no base64).', 'error');
      return;
    }
    const newProd: DairyProduct = {
      id: sku.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      sku,
      category: pCat,
      nameHi: pNameHi.trim(),
      nameEn: pNameEn.trim(),
      descHi: `${pNameHi.trim()} — ताज़ा शुद्ध डेयरी उत्पाद।`,
      descEn: `${pNameEn.trim()} — fresh pure dairy product.`,
      containerLabel: 'Dairy Pack',
      featured: false,
      inStock: Number(pStock) > 0,
      enabled: true,
      stockQty: Math.max(0, Number(pStock) || 0),
      lowStockThreshold: Math.max(0, Number(pLow) || 5),
      dailyStockLimit: Math.max(0, Number(pLimit) || 50),
      variants: [{ id: 'std', labelHi: pUnit, labelEn: pUnit, price: Math.round(price) }],
      imagePrompt: `Studio product photography of ${pNameEn.trim()}, clean marble surface, no text.`,
      photoUrl: pPhotoUrl.trim() || undefined,
      fallbackSvg: state.products[0].fallbackSvg,
    };
    const localRes = onAddProductLocal(newProd);
    if (!localRes.ok) {
      onNotify(localRes.error || 'SKU already exists.', 'warn');
      return;
    }
    try {
      await upsertCloudProduct(newProd, actor);
      setPSku('');
      setPNameHi('');
      setPNameEn('');
      setPPhotoUrl('');
      onNotify(`Saved ${sku} to Cloud ERP & catalog.`, 'success');
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    onDeleteProductLocal(target.id);
    try {
      await deleteCloudProduct(target.id, target.sku, actor);
      onNotify(`Deleted ${target.sku}`, 'info');
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleSaveSettings = async () => {
    const cleanWa = draftWhatsapp.replace(/\D/g, '');
    if (!(cleanWa.length === 10 || (cleanWa.length >= 11 && cleanWa.length <= 15))) {
      onNotify('Enter a valid WhatsApp order number (10 digits or with country code).', 'warn');
      return;
    }
    const normalizedWa = normalizeWhatsappNumber(cleanWa);
    try {
      await saveStoreSettings(
        {
          storeNameHi: storeSettings.storeNameHi || DEFAULT_STORE_SETTINGS.storeNameHi,
          storeNameEn: storeSettings.storeNameEn || DEFAULT_STORE_SETTINGS.storeNameEn,
          phonePrimary: storeSettings.phonePrimary || DEFAULT_STORE_SETTINGS.phonePrimary,
          phoneSecondary: storeSettings.phoneSecondary ?? DEFAULT_STORE_SETTINGS.phoneSecondary,
          whatsappPrimary: normalizedWa,
          addressHi: storeSettings.addressHi || DEFAULT_STORE_SETTINGS.addressHi,
          addressEn: storeSettings.addressEn || DEFAULT_STORE_SETTINGS.addressEn,
          defaultDeliveryCharge: Math.max(0, Math.round(Number(draftFee) || 0)),
          freeDeliveryAbove: Math.max(0, Math.round(Number(draftFreeAbove) || 0)),
          upiId: draftUpi.trim() || '8273591522@ybl',
          coupons: draftCoupons.slice(0, 15),
          onlinePaymentsEnabled: false,
        },
        actor
      );
      setDraftWhatsapp(normalizedWa);
      onNotify(`Store settings saved (WhatsApp: ${formatWhatsappDisplay(normalizedWa)}).`, 'success');
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleAddCoupon = () => {
    const code = cCode.trim().toUpperCase();
    const val = Math.round(Number(cVal) || 0);
    const min = Math.round(Number(cMin) || 0);
    if (!code || val <= 0) return;
    setDraftCoupons((prev) => [
      ...prev.filter((c) => c.code !== code),
      {
        code,
        type: 'flat',
        value: val,
        minOrder: min,
        maxDiscount: val,
        active: true,
        labelHi: `₹${min}+ पर ₹${val} छूट`,
        labelEn: `Flat ₹${val} off on ₹${min}+`,
      },
    ]);
    setCCode('');
  };

  const handleSaveSlot = async (slot: DeliverySlotConfig) => {
    const areas = slotAreasText
      ? slotAreasText.split(',').map((s) => s.trim()).filter(Boolean)
      : slot.areas;
    try {
      await saveDeliverySlot({ ...slot, areas }, actor);
      onNotify(`Updated slot ${slot.labelEn}`, 'success');
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleUpdatePinSetting = async (enable: boolean) => {
    try {
      if (enable) {
        if (!/^\d{4,6}$/.test(newPinInput.trim())) {
          onNotify('Enter a 4 to 6 digit numeric PIN.', 'warn');
          return;
        }
        const { hash, salt } = await hashConveniencePin(newPinInput.trim());
        await saveSecurityPinConfig({ pinEnabled: true, pinHash: hash, pinSalt: salt }, actor);
        setPinEnabled(true);
        setPinHash(hash);
        setPinSalt(salt);
        setNewPinInput('');
        onNotify('Optional Admin PIN lock enabled (hashed in Firestore).', 'success');
      } else {
        await saveSecurityPinConfig({ pinEnabled: false }, actor);
        setPinEnabled(false);
        setPinUnlocked(true);
        onNotify('Optional Admin PIN lock disabled.', 'info');
      }
    } catch (err) {
      onNotify(String(err instanceof Error ? err.message : err), 'error');
    }
  };

  const handleExportReport = () => {
    if (reportMode === 'daily' || reportMode === 'monthly') {
      downloadTextFile(buildSalesReportCsv(orders, reportMode), `kamal-${reportMode}-sales.csv`, 'text/csv;charset=utf-8');
    } else if (reportMode === 'stock') {
      downloadTextFile(buildStockReportCsv(state.products), 'kamal-stock-report.csv', 'text/csv;charset=utf-8');
    } else if (reportMode === 'customers') {
      downloadTextFile(buildCustomersCsv(customers), 'kamal-customers-report.csv', 'text/csv;charset=utf-8');
    } else if (reportMode === 'orders') {
      downloadTextFile(buildOrdersCsv(orders), 'kamal-orders-report.csv', 'text/csv;charset=utf-8');
    } else {
      downloadTextFile(buildDeliveryReportCsv(orders), 'kamal-delivery-report.csv', 'text/csv;charset=utf-8');
    }
    onNotify(`Exported ${reportMode} CSV report`, 'success');
  };

  const handleExportBackupJson = () => {
    const json = buildErpBackupJson({
      products: state.products,
      storeSettings,
      deliverySlots: effectiveSlots,
      orders,
      customers,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(json, `kamal-dairy-erp-backup-${stamp}.json`, 'application/json;charset=utf-8');
    onNotify(lang === 'hi' ? 'पूर्ण ERP JSON बैकअप डाउनलोड हुआ।' : 'Full ERP JSON backup downloaded.', 'success');
  };

  const tabs: { id: AdminSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: lang === 'hi' ? 'डैशबोर्ड' : 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'orders', label: lang === 'hi' ? `ऑर्डर (${orders.length})` : `Orders (${orders.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'products', label: lang === 'hi' ? `उत्पाद व स्टॉक` : 'Products & Stock', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'delivery', label: lang === 'hi' ? 'डिलीवरी' : 'Delivery', icon: <Truck className="w-4 h-4" /> },
    { id: 'customers', label: lang === 'hi' ? `ग्राहक (${customers.length})` : `Customers (${customers.length})`, icon: <Users className="w-4 h-4" /> },
    { id: 'reports', label: lang === 'hi' ? 'रिपोर्ट्स' : 'Reports', icon: <Download className="w-4 h-4" /> },
    { id: 'security', label: lang === 'hi' ? 'सुरक्षा व लॉग' : 'Security & Logs', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Top Admin Header */}
      <div className="ak-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--ak-ok)]" />
            <h1 className="font-display text-xl font-bold text-[var(--ak-ink)]">
              {BRAND_INFO.brandName} — Cloud ERP Admin
            </h1>
          </div>
          <div className="text-xs text-[var(--ak-ink-muted)] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{user.email}</span>
            <span className="font-mono-num text-[var(--ak-ok)] font-semibold">
              {isBootstrapAdmin ? 'Owner (Verified)' : 'Authorized Admin'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={() => setConfirmSeedOpen(true)}
            className="ak-btn-purple inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <CloudUpload className="w-3.5 h-3.5" />
            {seeding ? 'Syncing...' : 'Sync 30 Products to Cloud'}
          </button>
          <button
            type="button"
            onClick={onOpenPrintView}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> PDF Catalog
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-bad)]/40 text-[var(--ak-bad)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Section Nav */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-print">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              section === t.id
                ? 'ak-btn-primary'
                : 'bg-[var(--ak-surface)] border border-[var(--ak-border)] text-[var(--ak-ink-muted)]'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. OVERVIEW ANALYTICS (STRICTLY REAL RECORDS) */}
      {section === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Today's Orders", value: String(analytics.todayOrders), sub: `${analytics.totalOrders} total orders` },
              { label: "Today's Sales", value: formatINR(analytics.todaySales), sub: 'Excludes cancelled orders' },
              { label: 'Monthly Sales', value: formatINR(analytics.monthlySales), sub: new Date().toISOString().slice(0, 7) },
              { label: 'Low Stock Alerts', value: String(lowStockProducts.length), sub: `${state.products.length} catalog SKUs` },
              { label: 'Pending Orders', value: String(analytics.pendingOrders), sub: 'Active lifecycle' },
              { label: 'Delivered Orders', value: String(analytics.deliveredOrders), sub: 'Completed deliveries' },
              { label: 'Cancelled Orders', value: String(analytics.cancelledOrders), sub: 'Archived status' },
              { label: 'Cloud Customers', value: String(customers.length), sub: `${payments.length} payment records` },
            ].map((k) => (
              <div key={k.label} className="ak-card rounded-xl p-4 space-y-1">
                <div className="text-xs text-[var(--ak-ink-muted)]">{k.label}</div>
                <div className="text-2xl font-bold font-mono-num text-[var(--ak-ink)]">{k.value}</div>
                <div className="text-[11px] text-[var(--ak-ink-soft)]">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="ak-card rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--ak-ink)]">Best-Selling Products (Real Orders)</h2>
              {analytics.bestSellers.length === 0 ? (
                <p className="text-xs text-[var(--ak-ink-muted)] py-6 text-center">
                  No completed or active cloud orders yet. Figures update automatically from real Firestore orders.
                </p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ak-border)] text-left text-[var(--ak-ink-soft)]">
                      <th className="py-2">Product</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.bestSellers.map((b) => (
                      <tr key={b.sku} className="border-b border-[var(--ak-border)]/60">
                        <td className="py-2 font-medium">{b.nameEn} <span className="text-[var(--ak-ink-soft)]">({b.sku})</span></td>
                        <td className="py-2 text-right font-mono-num">{b.qtySold}</td>
                        <td className="py-2 text-right font-mono-num font-semibold">{formatINR(b.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="ak-card rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--ak-ink)]">Low-Stock & Unavailable Items</h2>
              {lowStockProducts.length === 0 ? (
                <p className="text-xs text-[var(--ak-ok)] font-medium py-6 text-center">
                  All {state.products.length} catalog items are well stocked.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--ak-border)] text-xs">
                  {lowStockProducts.slice(0, 10).map((p) => (
                    <li key={p.id} className="py-2 flex items-center justify-between gap-2">
                      <span><strong>{p.sku}</strong> — {p.nameEn}</span>
                      <span className="font-mono-num font-semibold text-[var(--ak-warn)]">
                        {!p.inStock ? 'OUT' : `${p.stockQty ?? 0} left`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. ORDER MANAGEMENT */}
      {section === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOrderStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                orderStatusFilter === 'all' ? 'ak-btn-primary' : 'bg-[var(--ak-surface)] border border-[var(--ak-border)]'
              }`}
            >
              All ({orders.length})
            </button>
            {ORDER_STATUS_FLOW.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  orderStatusFilter === st ? 'ak-btn-primary' : 'bg-[var(--ak-surface)] border border-[var(--ak-border)]'
                }`}
              >
                {ORDER_STATUS_META[st][lang]} ({orders.filter((o) => o.status === st).length})
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="ak-card rounded-2xl p-10 text-center text-xs text-[var(--ak-ink-muted)]">
              No orders in this status yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="ak-card rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ak-border)] pb-3">
                    <div className="space-y-0.5 text-xs">
                      <div className="font-mono-num font-bold text-sm text-[var(--ak-ink)]">{ord.orderNumber}</div>
                      <div className="font-semibold">{ord.customerName} · <span className="font-mono-num">{ord.customerPhone}</span></div>
                      <div className="text-[var(--ak-ink-muted)]">{ord.deliveryAddress}, {ord.deliveryArea}</div>
                      <div className="text-[var(--ak-ink-soft)]">{ord.deliveryDate} · {ord.deliverySlotLabel || ord.deliverySlotId}</div>
                    </div>
                    <div className="text-right space-y-1.5">
                      <div className="text-lg font-bold font-mono-num">{formatINR(ord.total)}</div>
                      <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${ORDER_STATUS_META[ord.status].colorClass}`}>
                        {ORDER_STATUS_META[ord.status][lang]}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={ord.status}
                      onChange={async (e) => {
                        const nextStatus = e.target.value as OrderStatus;
                        await updateOrderAdmin(ord, { status: nextStatus }, actor);
                        if (['confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(nextStatus)) {
                          const ded = deductStockForOrderIdempotent(inventoryLedger, ord, state.products, actor.email);
                          if (ded.ok && !ded.skipped) onUpdateInventoryLedger(ded.state);
                          else if (!ded.ok) onNotify(ded.error, 'warn');
                        } else if (nextStatus === 'cancelled') {
                          const res = restoreStockForCancelledOrderIdempotent(inventoryLedger, ord, state.products, actor.email);
                          if (!res.skipped) onUpdateInventoryLedger(res.state);
                        }
                        onNotify(`Order ${ord.orderNumber} updated`, 'success');
                      }}
                      className="ak-input rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {ORDER_STATUS_FLOW.map((st) => (
                        <option key={st} value={st}>{ORDER_STATUS_META[st].en}</option>
                      ))}
                    </select>

                    <select
                      value={ord.paymentStatus}
                      onChange={async (e) => {
                        await updateOrderAdmin(
                          ord,
                          { paymentStatus: e.target.value as 'pending' | 'recorded' | 'verified' },
                          actor
                        );
                        onNotify(`Payment status updated for ${ord.orderNumber}`, 'success');
                      }}
                      className="ak-input rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="pending">Payment: Pending</option>
                      <option value="recorded">Payment: Recorded</option>
                      <option value="verified">Payment: Verified</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(ord)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-3 py-1.5 font-semibold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Invoice
                    </button>
                    <a
                      href={buildOrderWhatsAppMessageUrl(ord, lang, activeWhatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ak-btn-wa inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Notify Customer
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. PRODUCTS & INVENTORY */}
      {section === 'products' && (
        <div className="space-y-5">
          <InventoryExpiryPanel
            lang={lang}
            products={state.products}
            ledger={inventoryLedger}
            actorEmail={actor.email}
            onUpdateLedger={onUpdateInventoryLedger}
            onNotify={onNotify}
          />

          <form onSubmit={handleCreateProduct} className="ak-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--ak-ink)] flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add Product (Local + Cloud ERP)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="SKU (AKD-031)" className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num" required />
              <select value={pCat} onChange={(e) => setPCat(e.target.value as DairyCategoryId)} className="ak-input rounded-xl px-3 py-2 text-xs">
                {DAIRY_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.labelEn}</option>
                ))}
              </select>
              <input value={pNameHi} onChange={(e) => setPNameHi(e.target.value)} placeholder="नाम (हिन्दी)" className="ak-input rounded-xl px-3 py-2 text-xs" required />
              <input value={pNameEn} onChange={(e) => setPNameEn(e.target.value)} placeholder="Name (English)" className="ak-input rounded-xl px-3 py-2 text-xs" required />
              <input value={pUnit} onChange={(e) => setPUnit(e.target.value)} placeholder="Pack (e.g. 1 L)" className="ak-input rounded-xl px-3 py-2 text-xs" required />
              <input type="number" value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Price INR" className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num" required />
              <input type="number" value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder="Stock Qty" className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num" />
              <input type="number" value={pLow} onChange={(e) => setPLow(e.target.value)} placeholder="Low Alert" className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num" />
              <input type="number" value={pLimit} onChange={(e) => setPLimit(e.target.value)} placeholder="Daily Limit" className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num" />
              <input value={pPhotoUrl} onChange={(e) => setPPhotoUrl(e.target.value)} placeholder="Safe Image URL (https://...)" className="ak-input rounded-xl px-3 py-2 text-xs sm:col-span-2" />
              <button type="submit" className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer">
                Save Product
              </button>
            </div>
          </form>

          <div className="ak-card rounded-2xl overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[var(--ak-surface-alt)] border-b border-[var(--ak-border)] text-left">
                <tr>
                  <th className="p-3">SKU / Product</th>
                  <th className="p-3">Variants & Rate</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ak-border)]">
                {state.products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3">
                      <div className="font-mono-num text-[11px] text-[var(--ak-ink-soft)]">{p.sku} · {p.category}</div>
                      <div className="font-bold text-[var(--ak-ink)]">{p.nameEn}</div>
                      <div className="text-[11px] text-[var(--ak-ink-muted)]">{p.nameHi}</div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.variants.map((v) => (
                          <label key={v.id} className="inline-flex items-center gap-1 rounded-lg border border-[var(--ak-border)] bg-[var(--ak-surface-alt)] px-2 py-1">
                            <span>{v.labelEn}: ₹</span>
                            <input
                              type="number"
                              value={v.price}
                              onChange={(e) => onUpdateVariantPrice(p.id, v.id, Math.max(0, Number(e.target.value) || 0))}
                              className="w-12 bg-transparent font-mono-num font-bold outline-none"
                            />
                          </label>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => onToggleStock(p.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          p.inStock ? 'bg-[var(--ak-ok-soft)] text-[var(--ak-ok)]' : 'bg-[var(--ak-bad-soft)] text-[var(--ak-bad)]'
                        }`}
                      >
                        {p.inStock ? 'In Stock' : 'Out'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFeatured(p.id)}
                        className="ml-1.5 px-2 py-1 rounded-lg border border-[var(--ak-border)] text-[10px] font-semibold cursor-pointer"
                      >
                        {p.featured ? '★ Gold' : '☆'}
                      </button>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => upsertCloudProduct(p, actor).then(() => onNotify(`Synced ${p.sku}`, 'success')).catch((e) => onNotify(String(e), 'error'))}
                        className="rounded-lg border border-[var(--ak-border)] px-2.5 py-1 font-semibold cursor-pointer"
                      >
                        Sync
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAssetModal(p)}
                        className="rounded-lg border border-[var(--ak-border)] px-2.5 py-1 font-semibold cursor-pointer"
                      >
                        Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(p)}
                        aria-label={`Delete ${p.sku}`}
                        className="p-1.5 rounded-lg text-[var(--ak-bad)] hover:bg-[var(--ak-bad-soft)] cursor-pointer align-middle"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. DELIVERY MANAGEMENT */}
      {section === 'delivery' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {effectiveSlots.map((slot) => (
              <div key={slot.id} className="ak-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">{slot.labelEn}</h3>
                  <span className="font-mono-num text-xs text-[var(--ak-brand)]">₹{slot.charge} (Free ≥ ₹{slot.freeAbove})</span>
                </div>
                <p className="text-xs text-[var(--ak-ink-muted)]">Areas: {slot.areas.join(', ')}</p>
                {selectedSlotId === slot.id ? (
                  <div className="space-y-2">
                    <input
                      value={slotAreasText}
                      onChange={(e) => setSlotAreasText(e.target.value)}
                      placeholder="Comma-separated areas"
                      className="ak-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveSlot(slot)}
                      className="ak-btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Save Areas to Cloud
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlotId(slot.id);
                      setSlotAreasText(slot.areas.join(', '));
                    }}
                    className="rounded-xl border border-[var(--ak-border)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    Edit Service Areas
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="ak-card rounded-2xl p-5 space-y-3 overflow-x-auto">
            <h2 className="text-sm font-bold">Daily Delivery Dispatch List</h2>
            {orders.filter((o) => o.status !== 'cancelled').length === 0 ? (
              <p className="text-xs text-[var(--ak-ink-muted)]">No active deliveries scheduled yet.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--ak-border)] text-left text-[var(--ak-ink-soft)]">
                    <th className="py-2">Order</th>
                    <th className="py-2">Area / Slot</th>
                    <th className="py-2">Assigned Rider</th>
                    <th className="py-2">Rider Phone</th>
                    <th className="py-2 text-right">Assign</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)]">
                  {orders.filter((o) => o.status !== 'cancelled').map((ord) => (
                    <DeliveryAssignRow key={ord.id} order={ord} onAssign={(name, phone) => updateOrderAdmin(ord, { assignedDeliveryName: name, assignedDeliveryPhone: phone }, actor).then(() => onNotify(`Rider saved for ${ord.orderNumber}`, 'success'))} />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* 5. CUSTOMERS & DELETION REQUESTS */}
      {section === 'customers' && (
        <div className="space-y-5">
          <div className="ak-card rounded-2xl p-5 overflow-x-auto">
            <h2 className="text-sm font-bold mb-3">Registered Cloud Customers ({customers.length})</h2>
            {customers.length === 0 ? (
              <p className="text-xs text-[var(--ak-ink-muted)]">No cloud customer records yet.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--ak-border)] text-left text-[var(--ak-ink-soft)]">
                    <th className="py-2">Customer</th>
                    <th className="py-2">Phone</th>
                    <th className="py-2">Area / Address</th>
                    <th className="py-2">Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)]">
                  {customers.map((c) => (
                    <tr key={c.uid}>
                      <td className="py-2 font-semibold">{c.name} <div className="text-[10px] text-[var(--ak-ink-soft)]">{c.email}</div></td>
                      <td className="py-2 font-mono-num">{c.phone}</td>
                      <td className="py-2 text-[var(--ak-ink-muted)]">{c.defaultArea} — {c.defaultAddress}</td>
                      <td className="py-2 font-mono-num">{c.totalOrders}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="ak-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Account Deletion Requests ({deletionReqs.length})</h2>
            {deletionReqs.length === 0 ? (
              <p className="text-xs text-[var(--ak-ink-muted)]">No pending deletion requests.</p>
            ) : (
              deletionReqs.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ak-border)] pb-2 text-xs">
                  <div>
                    <strong>{r.email}</strong> — <span className="text-[var(--ak-ink-muted)]">{r.reason}</span>
                  </div>
                  <select
                    value={r.status}
                    onChange={(e) =>
                      updateDeletionRequestStatus(r.id, e.target.value as 'pending' | 'reviewed' | 'completed', actor).then(() =>
                        onNotify('Deletion request updated', 'success')
                      )
                    }
                    className="ak-input rounded-lg px-2 py-1 text-xs"
                  >
                    <option value="pending">Pending</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 6. REPORTS */}
      {section === 'reports' && (
        <div className="ak-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['daily', 'monthly', 'stock', 'customers', 'orders', 'delivery'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setReportMode(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    reportMode === m ? 'ak-btn-primary' : 'bg-[var(--ak-surface-alt)] border border-[var(--ak-border)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleExportReport}
                className="ak-btn-purple inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
              <button
                type="button"
                onClick={handleExportBackupJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-brand)]/40 text-[var(--ak-brand)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Backup JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ak-border)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          </div>

          <div className="text-xs text-[var(--ak-ink-muted)] border-t border-[var(--ak-border)] pt-3">
            Report preview derived strictly from live store records ({orders.length} cloud orders, {state.products.length} products, {customers.length} customers). Formula-leading CSV cells are safely escaped.
          </div>
          {reportMode === 'stock' && (
            <div className="overflow-x-auto space-y-2">
              <div className="text-xs font-mono-num">
                In stock: {state.products.filter((p) => p.inStock).length} · Out of stock: {state.products.filter((p) => !p.inStock).length} · Low stock alerts: {lowStockProducts.length}
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--ak-border)] text-left text-[var(--ak-ink-soft)]">
                    <th className="py-1.5">SKU</th>
                    <th className="py-1.5">Product</th>
                    <th className="py-1.5">Category</th>
                    <th className="py-1.5 text-right">From Rate</th>
                    <th className="py-1.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)]/60">
                  {state.products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-1.5 font-mono-num">{p.sku}</td>
                      <td className="py-1.5 font-medium">{lang === 'hi' ? p.nameHi : p.nameEn}</td>
                      <td className="py-1.5 capitalize text-[var(--ak-ink-muted)]">{p.category}</td>
                      <td className="py-1.5 text-right font-mono-num">{formatINR(Math.min(...p.variants.map((v) => v.price)))}</td>
                      <td className={`py-1.5 text-right font-semibold ${p.inStock ? 'text-[var(--ak-ok)]' : 'text-[var(--ak-bad)]'}`}>
                        {p.inStock ? 'In Stock' : 'Out'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {(reportMode === 'daily' || reportMode === 'monthly') && (
            <div className="space-y-2">
              <div className="text-xs font-mono-num">
                Today sales: {formatINR(analytics.todaySales)} ({analytics.todayOrders} orders) · Monthly sales: {formatINR(analytics.monthlySales)} · Delivered: {analytics.deliveredOrders} · Cancelled: {analytics.cancelledOrders}
              </div>
              {analytics.bestSellers.length > 0 && (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ak-border)] text-left text-[var(--ak-ink-soft)]">
                      <th className="py-1.5">SKU</th>
                      <th className="py-1.5">Best Seller</th>
                      <th className="py-1.5 text-right">Qty</th>
                      <th className="py-1.5 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ak-border)]/60">
                    {analytics.bestSellers.map((b) => (
                      <tr key={b.sku}>
                        <td className="py-1.5 font-mono-num">{b.sku}</td>
                        <td className="py-1.5">{b.nameEn}</td>
                        <td className="py-1.5 text-right font-mono-num">{b.qtySold}</td>
                        <td className="py-1.5 text-right font-mono-num font-semibold">{formatINR(b.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
          {reportMode === 'customers' && (
            <div className="text-xs text-[var(--ak-ink-muted)]">
              Registered cloud customers: <strong className="font-mono-num text-[var(--ak-ink)]">{customers.length}</strong> · Account deletion requests: <strong className="font-mono-num text-[var(--ak-ink)]">{deletionReqs.length}</strong>
            </div>
          )}
          {(reportMode === 'orders' || reportMode === 'delivery') && (
            <div className="text-xs text-[var(--ak-ink-muted)]">
              Active orders: <strong className="font-mono-num text-[var(--ak-ink)]">{orders.filter((o) => o.status !== 'cancelled').length}</strong> · Total recorded: <strong className="font-mono-num text-[var(--ak-ink)]">{orders.length}</strong>
            </div>
          )}
        </div>
      )}

      {/* 7. SECURITY, SETTINGS, COUPONS & AUDIT LOGS */}
      {section === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="ak-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold">Delivery Fees, WhatsApp, Coupons & UPI Record</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label className="text-xs space-y-1">
                <span className="text-[var(--ak-ink-muted)]">Delivery Fee ₹</span>
                <input type="number" value={draftFee} onChange={(e) => setDraftFee(e.target.value)} className="ak-input w-full rounded-xl px-3 py-2 text-xs font-mono-num" />
              </label>
              <label className="text-xs space-y-1">
                <span className="text-[var(--ak-ink-muted)]">Free Above ₹</span>
                <input type="number" value={draftFreeAbove} onChange={(e) => setDraftFreeAbove(e.target.value)} className="ak-input w-full rounded-xl px-3 py-2 text-xs font-mono-num" />
              </label>
              <label className="text-xs space-y-1">
                <span className="text-[var(--ak-ink-muted)]">UPI ID</span>
                <input value={draftUpi} onChange={(e) => setDraftUpi(e.target.value)} className="ak-input w-full rounded-xl px-3 py-2 text-xs" />
              </label>
              <label className="text-xs space-y-1">
                <span className="text-[var(--ak-ink-muted)]">WhatsApp Order No.</span>
                <input value={draftWhatsapp} onChange={(e) => setDraftWhatsapp(e.target.value)} placeholder="917217228823" className="ak-input w-full rounded-xl px-3 py-2 text-xs font-mono-num" />
              </label>
            </div>
            <div className="flex gap-2">
              <input value={cCode} onChange={(e) => setCCode(e.target.value.toUpperCase())} placeholder="Code" className="ak-input w-28 rounded-xl px-2.5 py-1.5 text-xs font-mono-num" />
              <input type="number" value={cVal} onChange={(e) => setCVal(e.target.value)} placeholder="Off ₹" className="ak-input w-20 rounded-xl px-2.5 py-1.5 text-xs font-mono-num" />
              <input type="number" value={cMin} onChange={(e) => setCMin(e.target.value)} placeholder="Min ₹" className="ak-input w-20 rounded-xl px-2.5 py-1.5 text-xs font-mono-num" />
              <button type="button" onClick={handleAddCoupon} className="rounded-xl border border-[var(--ak-border)] px-3 py-1.5 text-xs font-semibold cursor-pointer">Add Coupon</button>
            </div>
            <ul className="space-y-1 text-xs">
              {draftCoupons.map((c) => (
                <li key={c.code} className="flex items-center justify-between bg-[var(--ak-surface-alt)] rounded-lg px-3 py-1.5">
                  <span><strong className="font-mono-num">{c.code}</strong> — {c.labelEn}</span>
                  <button type="button" onClick={() => setDraftCoupons((p) => p.filter((x) => x.code !== c.code))} className="text-[var(--ak-bad)] cursor-pointer">Remove</button>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-[var(--ak-warn)] font-medium">
              Online payment gateway is intentionally disabled (`onlinePaymentsEnabled: false`). Only COD and manual UPI records are active.
            </p>
            <button type="button" onClick={handleSaveSettings} className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer">
              Save Settings to Firestore
            </button>
          </div>

          <div className="ak-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Lock className="w-4 h-4" /> Extra Admin PIN Convenience Lock
            </h2>
            <p className="text-xs text-[var(--ak-ink-muted)] leading-relaxed">
              This optional PIN is stored as a salted SHA-256 hash inside admin-only `settings/security`. It adds a quick screen lock <strong>on top of</strong> verified Firebase Auth — never replacing it.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                placeholder="New 4–6 digit PIN"
                className="ak-input rounded-xl px-3 py-2 text-xs font-mono-num flex-1"
              />
              <button type="button" onClick={() => handleUpdatePinSetting(true)} className="ak-btn-primary rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer">
                {pinEnabled ? 'Update PIN' : 'Enable PIN'}
              </button>
              {pinEnabled && (
                <button type="button" onClick={() => handleUpdatePinSetting(false)} className="rounded-xl border border-[var(--ak-bad)]/40 text-[var(--ak-bad)] px-3 py-2 text-xs font-semibold cursor-pointer">
                  Disable
                </button>
              )}
            </div>

            {isBootstrapAdmin && (
              <div className="pt-3 border-t border-[var(--ak-border)] space-y-2">
                <h3 className="text-xs font-bold">Grant Admin Role (Owner Only)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input value={grantUid} onChange={(e) => setGrantUid(e.target.value)} placeholder="Firebase UID" className="ak-input rounded-lg px-2.5 py-1.5 text-xs font-mono-num" />
                  <input value={grantEmail} onChange={(e) => setGrantEmail(e.target.value)} placeholder="Email" className="ak-input rounded-lg px-2.5 py-1.5 text-xs" />
                  <input value={grantName} onChange={(e) => setGrantName(e.target.value)} placeholder="Name" className="ak-input rounded-lg px-2.5 py-1.5 text-xs" />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await grantAdminRole(grantUid, grantEmail, grantName || grantEmail, 'manager', actor);
                      setGrantUid('');
                      setGrantEmail('');
                      setGrantName('');
                      onNotify('Admin role granted', 'success');
                    } catch (e) {
                      onNotify(String(e instanceof Error ? e.message : e), 'error');
                    }
                  }}
                  className="ak-btn-purple rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Grant Manager Access
                </button>
                <div className="text-[11px] text-[var(--ak-ink-soft)]">
                  Active admins: {admins.map((a) => `${a.email} (${a.role})`).join(', ') || user.email}
                </div>
              </div>
            )}
          </div>

          {/* Immutable Activity Log */}
          <div className="ak-card rounded-2xl p-5 space-y-3 lg:col-span-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Activity className="w-4 h-4" /> Immutable Activity Audit Logs ({logs.length})
            </h2>
            {logs.length === 0 ? (
              <p className="text-xs text-[var(--ak-ink-muted)]">No admin activity logged yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--ak-border)] text-xs max-h-64 overflow-y-auto">
                {logs.map((l) => (
                  <li key={l.id} className="py-2 flex flex-wrap justify-between gap-2">
                    <span>
                      <strong className="font-mono-num text-[var(--ak-brand)]">{l.action}</strong> · {l.summary}
                    </span>
                    <span className="text-[var(--ak-ink-soft)]">{l.actorEmail}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Sync Catalog Confirmation Modal */}
      {confirmSeedOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setConfirmSeedOpen(false)}>
          <div className="ak-card max-w-sm w-full rounded-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg font-bold text-[var(--ak-ink)]">
              {lang === 'hi' ? 'क्लाउड सिंक की पुष्टि करें' : 'Confirm Cloud Catalog Sync'}
            </h3>
            <p className="text-xs text-[var(--ak-ink-muted)] leading-relaxed">
              {lang === 'hi'
                ? 'यह बटन वर्तमान कैटलॉग, श्रेणियों, डिलीवरी स्लॉट्स और स्टोर सेटिंग्स को Firestore में अपडेट करेगा। कृपया पहले JSON बैकअप डाउनलोड करें।'
                : 'This overwrites cloud product records, delivery slots, and settings/store with the current local state. Please download a JSON backup first.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSeedOpen(false)}
                className="rounded-xl border border-[var(--ak-border)] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSeedOpen(false);
                  void handleSeedCatalog();
                }}
                className="ak-btn-purple rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Sync Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setConfirmDelete(null)}>
          <div className="ak-card max-w-sm w-full rounded-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg font-bold text-[var(--ak-ink)]">Confirm Delete</h3>
            <p className="text-xs text-[var(--ak-ink-muted)]">
              Are you sure you want to delete <strong>{confirmDelete.sku} — {confirmDelete.nameEn}</strong> from both local catalog and Firestore?
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-xl border border-[var(--ak-border)] px-4 py-2 text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleConfirmDeleteProduct} className="rounded-xl bg-[var(--ak-bad)] text-white px-4 py-2 text-xs font-semibold cursor-pointer">
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setInvoiceOrder(null)}>
          <div className="ak-card max-w-lg w-full rounded-2xl p-6 space-y-4 bg-white text-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between border-b pb-3">
              <div>
                <h3 className="font-display text-lg font-bold">{BRAND_INFO.brandName}</h3>
                <p className="text-xs text-slate-600">कमल दूध भण्डार · Call: {BRAND_INFO.phone}, {BRAND_INFO.phoneSecondary} · WhatsApp: {activeWhatsappDisplay}</p>
              </div>
              <div className="text-right text-xs font-mono-num">
                <div className="font-bold">{invoiceOrder.orderNumber}</div>
                <div>{parseOrderDateIso(invoiceOrder).slice(0, 10) || invoiceOrder.deliveryDate}</div>
              </div>
            </div>
            <div className="text-xs space-y-0.5">
              <div><strong>Customer:</strong> {invoiceOrder.customerName} ({invoiceOrder.customerPhone})</div>
              <div><strong>Address:</strong> {invoiceOrder.deliveryAddress}, {invoiceOrder.deliveryArea}</div>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-1">Item</th>
                  <th className="py-1 text-right">Qty</th>
                  <th className="py-1 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((it, i) => (
                  <tr key={i} className="border-b border-slate-200">
                    <td className="py-1">{it.nameEn} ({it.variantLabel})</td>
                    <td className="py-1 text-right font-mono-num">{it.qty}</td>
                    <td className="py-1 text-right font-mono-num">{formatINR(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-right text-sm font-bold font-mono-num">Grand Total: {formatINR(invoiceOrder.total)}</div>
            <div className="flex justify-end gap-2 no-print">
              <button type="button" onClick={() => window.print()} className="ak-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer">
                Print Invoice
              </button>
              <button type="button" onClick={() => setInvoiceOrder(null)} className="rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DeliveryAssignRow: React.FC<{
  order: CloudOrder;
  onAssign: (name: string, phone: string) => void;
}> = ({ order, onAssign }) => {
  const [name, setName] = useState(order.assignedDeliveryName || '');
  const [phone, setPhone] = useState(order.assignedDeliveryPhone || '');
  return (
    <tr>
      <td className="py-2 font-mono-num font-semibold">{order.orderNumber}</td>
      <td className="py-2">{order.deliveryArea}<div className="text-[10px] text-[var(--ak-ink-soft)]">{order.deliveryDate}</div></td>
      <td className="py-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Rider name" className="ak-input rounded-lg px-2 py-1 text-xs w-32" />
      </td>
      <td className="py-2">
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="ak-input rounded-lg px-2 py-1 text-xs w-28 font-mono-num" />
      </td>
      <td className="py-2 text-right">
        <button type="button" onClick={() => onAssign(name, phone)} className="ak-btn-primary rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer">
          Save
        </button>
      </td>
    </tr>
  );
};
