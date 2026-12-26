import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DAIRY_CATEGORIES, INITIAL_DAIRY_PRODUCTS } from '../data/dairyCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DairyProduct } from '../types/dairy';
import {
  ActivityLogEntry,
  AdminRecord,
  CloudOrder,
  CustomerRecord,
  DeletionRequestRecord,
  DeliverySlotConfig,
  FavoriteRecord,
  InventoryRecord,
  OrderStatus,
  PaymentRecord,
  SavedAddress,
  SecuritySettingsConfig,
  StoreSettingsConfig,
} from '../types/erp';
import {
  DEFAULT_DELIVERY_SLOTS,
  DEFAULT_STORE_SETTINGS,
  generateSafeId,
  isSafeImageUrl,
  sanitizePlainText,
} from '../utils/erp';

const MAX_LIST_LIMIT = 100;

function fallbackSvgBySku(sku: string, productId: string): string {
  const match = INITIAL_DAIRY_PRODUCTS.find((p) => p.sku === sku || p.id === productId);
  return match?.fallbackSvg || INITIAL_DAIRY_PRODUCTS[0].fallbackSvg;
}

export async function withRetry<T>(fn: () => Promise<T>, attempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = String(err instanceof Error ? err.message : err).toLowerCase();
      if (msg.includes('permission') || msg.includes('already exists')) throw err;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
      }
    }
  }
  throw lastErr;
}

export function subscribePublicProducts(
  onData: (products: DairyProduct[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'products'), limit(MAX_LIST_LIMIT));
  return onSnapshot(
    q,
    (snap) => {
      const rows: DairyProduct[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const id = String(data.id || d.id);
        const sku = String(data.sku || '');
        return {
          id,
          sku,
          category: data.category as DairyProduct['category'],
          nameHi: String(data.nameHi || ''),
          nameEn: String(data.nameEn || ''),
          descHi: String(data.descHi || ''),
          descEn: String(data.descEn || ''),
          containerLabel: String(data.containerLabel || 'Pack'),
          featured: Boolean(data.featured),
          inStock: Boolean(data.inStock),
          enabled: data.enabled !== false,
          stockQty: Number(data.stockQty ?? 0),
          lowStockThreshold: Number(data.lowStockThreshold ?? 5),
          dailyStockLimit: Number(data.dailyStockLimit ?? 50),
          variants: Array.isArray(data.variants) ? (data.variants as DairyProduct['variants']) : [],
          imagePrompt: String(data.imagePrompt || ''),
          photoUrl: typeof data.photoUrl === 'string' && data.photoUrl ? data.photoUrl : undefined,
          fallbackSvg: fallbackSvgBySku(sku, id),
        };
      });
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'products');
      onError?.(err);
    }
  );
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettingsConfig) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'store'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as StoreSettingsConfig);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, 'settings/store');
    }
  );
}

export function subscribeDeliverySlots(
  onData: (slots: DeliverySlotConfig[]) => void
): Unsubscribe {
  const q = query(collection(db, 'deliverySlots'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as DeliverySlotConfig);
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'deliverySlots');
    }
  );
}

export function subscribeUserOrders(
  userId: string,
  onData: (orders: CloudOrder[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'orders'),
    where('userId', '==', userId),
    limit(MAX_LIST_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      const orders = snap.docs.map((d) => ({
        ...(d.data() as CloudOrder),
        id: d.id,
      }));
      orders.sort((a, b) => {
        const at = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const bt = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return bt - at;
      });
      onData(orders);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `orders(user=${userId})`);
      onError?.(err);
    }
  );
}

export function subscribeAllOrdersAdmin(
  onData: (orders: CloudOrder[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(MAX_LIST_LIMIT));
  return onSnapshot(
    q,
    (snap) => {
      const orders = snap.docs.map((d) => ({
        ...(d.data() as CloudOrder),
        id: d.id,
      }));
      onData(orders);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'orders');
      onError?.(err);
    }
  );
}

export function subscribeCustomersAdmin(
  onData: (customers: CustomerRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'customers'), limit(MAX_LIST_LIMIT));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as CustomerRecord)),
    (err) => handleFirestoreError(err, OperationType.LIST, 'customers')
  );
}

export function subscribeInventoryAdmin(
  onData: (items: InventoryRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'inventory'), limit(MAX_LIST_LIMIT));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as InventoryRecord)),
    (err) => handleFirestoreError(err, OperationType.LIST, 'inventory')
  );
}

export function subscribePaymentsAdmin(
  onData: (payments: PaymentRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'payments'), limit(MAX_LIST_LIMIT));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as PaymentRecord)),
    (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
  );
}

export function subscribeActivityLogsAdmin(
  onData: (logs: ActivityLogEntry[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'activityLogs'),
    orderBy('createdAt', 'desc'),
    limit(MAX_LIST_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as ActivityLogEntry)),
    (err) => handleFirestoreError(err, OperationType.LIST, 'activityLogs')
  );
}

export function subscribeDeletionRequestsAdmin(
  onData: (items: DeletionRequestRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'deletionRequests'), limit(MAX_LIST_LIMIT));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as DeletionRequestRecord)),
    (err) => handleFirestoreError(err, OperationType.LIST, 'deletionRequests')
  );
}

export function subscribeAdminsList(
  onData: (admins: AdminRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'admins'), limit(50));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as AdminRecord)),
    (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
  );
}

export function subscribeUserAddresses(
  userId: string,
  onData: (items: SavedAddress[]) => void
): Unsubscribe {
  const q = query(collection(db, 'users', userId, 'addresses'), limit(20));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as SavedAddress)),
    (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/addresses`)
  );
}

export function subscribeUserFavorites(
  userId: string,
  onData: (items: FavoriteRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'users', userId, 'favorites'), limit(50));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as FavoriteRecord)),
    (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/favorites`)
  );
}

export async function logAdminActivity(params: {
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}): Promise<void> {
  const id = generateSafeId('log');
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      id,
      actorUid: params.actorUid,
      actorEmail: sanitizePlainText(params.actorEmail, 180),
      action: sanitizePlainText(params.action, 80),
      entityType: sanitizePlainText(params.entityType, 60),
      entityId: sanitizePlainText(params.entityId, 128),
      summary: sanitizePlainText(params.summary, 400),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `activityLogs/${id}`);
  }
}

export async function upsertCloudProduct(
  product: DairyProduct,
  actor: { uid: string; email: string }
): Promise<void> {
  const photo = product.photoUrl?.trim() || '';
  if (photo && !isSafeImageUrl(photo)) {
    throw new Error('Image URL must be https://, http://, or a local /src/assets/ path (no base64 blobs).');
  }
  const cleanId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const stockQty = Math.max(0, Math.round(product.stockQty ?? (product.inStock ? 25 : 0)));
  const lowStockThreshold = Math.max(0, Math.round(product.lowStockThreshold ?? 5));
  const dailyStockLimit = Math.max(0, Math.round(product.dailyStockLimit ?? 50));

  const payload = {
    id: cleanId,
    sku: sanitizePlainText(product.sku, 40),
    category: product.category,
    nameHi: sanitizePlainText(product.nameHi, 120),
    nameEn: sanitizePlainText(product.nameEn, 120),
    descHi: sanitizePlainText(product.descHi, 500),
    descEn: sanitizePlainText(product.descEn, 500),
    containerLabel: sanitizePlainText(product.containerLabel, 100),
    featured: Boolean(product.featured),
    inStock: Boolean(product.inStock),
    enabled: product.enabled !== false,
    stockQty,
    lowStockThreshold,
    dailyStockLimit,
    variants: product.variants.slice(0, 10).map((v) => ({
      id: v.id,
      labelHi: v.labelHi,
      labelEn: v.labelEn,
      price: Math.max(0, Math.round(v.price)),
      ...(v.mrp !== undefined ? { mrp: Math.max(0, Math.round(v.mrp)) } : {}),
    })),
    imagePrompt: sanitizePlainText(product.imagePrompt || `${product.nameEn} studio photo`, 1200),
    photoUrl: photo,
    updatedAt: serverTimestamp(),
  };

  try {
    await withRetry(() => setDoc(doc(db, 'products', cleanId), payload));
    await setDoc(doc(db, 'inventory', cleanId), {
      productId: cleanId,
      sku: payload.sku,
      nameEn: payload.nameEn,
      currentStock: stockQty,
      dailyLimit: dailyStockLimit,
      lowStockThreshold,
      lastReason: 'Admin product sync',
      updatedBy: actor.email,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPSERT_PRODUCT',
      entityType: 'products',
      entityId: cleanId,
      summary: `Saved product ${payload.sku} (${payload.nameEn}) — stock ${stockQty}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `products/${cleanId}`);
    throw err;
  }
}

export async function deleteCloudProduct(
  productId: string,
  sku: string,
  actor: { uid: string; email: string }
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
    await deleteDoc(doc(db, 'inventory', productId)).catch(() => {});
    await logAdminActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'DELETE_PRODUCT',
      entityType: 'products',
      entityId: productId,
      summary: `Deleted product ${sku} (${productId})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    throw err;
  }
}

/**
 * Seeds the 30 existing catalog items, 5 categories, 2 delivery slots, and store settings
 * in safe small batches (<= 10 writes per batch) on explicit admin button click.
 */
export async function seedCloudCatalogFromLocal(
  products: DairyProduct[],
  actor: { uid: string; email: string }
): Promise<{ seededProducts: number }> {
  const catBatch = writeBatch(db);
  DAIRY_CATEGORIES.forEach((cat, idx) => {
    catBatch.set(doc(db, 'categories', cat.id), {
      ...cat,
      sortOrder: idx + 1,
      active: true,
      updatedAt: serverTimestamp(),
    });
  });
  DEFAULT_DELIVERY_SLOTS.forEach((slot) => {
    catBatch.set(doc(db, 'deliverySlots', slot.id), {
      ...slot,
      updatedAt: serverTimestamp(),
    });
  });
  catBatch.set(doc(db, 'settings', 'store'), {
    ...DEFAULT_STORE_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  await catBatch.commit();

  // Chunk products in groups of 5 (each product writes both products/ and inventory/ = 10 ops/batch)
  const chunkSize = 5;
  for (let i = 0; i < products.length; i += chunkSize) {
    const chunk = products.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const p of chunk) {
      const cleanId = p.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      const photo = p.photoUrl && isSafeImageUrl(p.photoUrl) ? p.photoUrl : '';
      const stockQty = Math.max(0, Math.round(p.stockQty ?? (p.inStock ? 25 : 0)));
      const lowStockThreshold = Math.max(0, Math.round(p.lowStockThreshold ?? 5));
      const dailyStockLimit = Math.max(0, Math.round(p.dailyStockLimit ?? 50));

      batch.set(doc(db, 'products', cleanId), {
        id: cleanId,
        sku: sanitizePlainText(p.sku, 40),
        category: p.category,
        nameHi: sanitizePlainText(p.nameHi, 120),
        nameEn: sanitizePlainText(p.nameEn, 120),
        descHi: sanitizePlainText(p.descHi, 500),
        descEn: sanitizePlainText(p.descEn, 500),
        containerLabel: sanitizePlainText(p.containerLabel, 100),
        featured: Boolean(p.featured),
        inStock: Boolean(p.inStock),
        enabled: p.enabled !== false,
        stockQty,
        lowStockThreshold,
        dailyStockLimit,
        variants: p.variants.slice(0, 10).map((v) => ({
          id: v.id,
          labelHi: v.labelHi,
          labelEn: v.labelEn,
          price: Math.max(0, Math.round(v.price)),
          ...(v.mrp !== undefined ? { mrp: Math.max(0, Math.round(v.mrp)) } : {}),
        })),
        imagePrompt: sanitizePlainText(p.imagePrompt, 1200),
        photoUrl: photo,
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'inventory', cleanId), {
        productId: cleanId,
        sku: sanitizePlainText(p.sku, 40),
        nameEn: sanitizePlainText(p.nameEn, 120),
        currentStock: stockQty,
        dailyLimit: dailyStockLimit,
        lowStockThreshold,
        lastReason: 'Initial catalog cloud sync',
        updatedBy: actor.email,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  await logAdminActivity({
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'SEED_CATALOG',
    entityType: 'products',
    entityId: 'catalog',
    summary: `Synced ${products.length} products, categories, slots, and store settings to Firestore.`,
  });

  return { seededProducts: products.length };
}

export async function createCloudOrder(
  payload: Omit<CloudOrder, 'createdAt' | 'updatedAt'>
): Promise<{ ok: true; duplicate: boolean; orderId: string }> {
  const ref = doc(db, 'orders', payload.id);
  try {
    // Check if idempotent order already exists before creating
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return { ok: true, duplicate: true, orderId: payload.id };
    }

    const docData: Record<string, unknown> = {
      id: payload.id,
      orderNumber: payload.orderNumber,
      idempotencyKey: payload.idempotencyKey,
      userId: payload.userId,
      customerName: sanitizePlainText(payload.customerName, 120),
      customerPhone: sanitizePlainText(payload.customerPhone, 20),
      ...(payload.customerEmail ? { customerEmail: sanitizePlainText(payload.customerEmail, 180) } : {}),
      deliveryAddress: sanitizePlainText(payload.deliveryAddress, 350),
      deliveryArea: sanitizePlainText(payload.deliveryArea, 100),
      deliveryDate: payload.deliveryDate,
      deliverySlotId: payload.deliverySlotId,
      ...(payload.deliverySlotLabel ? { deliverySlotLabel: sanitizePlainText(payload.deliverySlotLabel, 100) } : {}),
      ...(payload.note ? { note: sanitizePlainText(payload.note, 400) } : {}),
      items: payload.items.slice(0, 30),
      subtotal: Math.max(0, Math.round(payload.subtotal)),
      discountAmount: Math.max(0, Math.round(payload.discountAmount)),
      ...(payload.couponCode ? { couponCode: sanitizePlainText(payload.couponCode, 40) } : {}),
      deliveryCharge: Math.max(0, Math.round(payload.deliveryCharge)),
      total: Math.max(0, Math.round(payload.total)),
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'pending',
      ...(payload.paymentRef ? { paymentRef: sanitizePlainText(payload.paymentRef, 100) } : {}),
      status: 'new',
      statusHistory: payload.statusHistory.slice(0, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, docData);

    // Ensure customer CRM doc exists for owner (with zeroed counters per rules)
    const custRef = doc(db, 'customers', payload.userId);
    const custSnap = await getDoc(custRef).catch(() => null);
    if (!custSnap || !custSnap.exists()) {
      await setDoc(custRef, {
        uid: payload.userId,
        name: sanitizePlainText(payload.customerName, 120),
        phone: sanitizePlainText(payload.customerPhone, 20),
        ...(payload.customerEmail ? { email: sanitizePlainText(payload.customerEmail, 180) } : {}),
        defaultAddress: sanitizePlainText(payload.deliveryAddress, 350),
        defaultArea: sanitizePlainText(payload.deliveryArea, 100),
        totalOrders: 0,
        totalSpent: 0,
        deletionRequested: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    return { ok: true, duplicate: false, orderId: payload.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${payload.id}`);
    throw err;
  }
}

export async function updateOrderAdmin(
  order: CloudOrder,
  patch: {
    status?: OrderStatus;
    paymentStatus?: 'pending' | 'recorded' | 'verified';
    paymentRef?: string;
    assignedDeliveryName?: string;
    assignedDeliveryPhone?: string;
    note?: string;
  },
  actor: { uid: string; email: string }
): Promise<void> {
  const nextStatus = patch.status ?? order.status;
  const nextHistory = [...(order.statusHistory || [])];
  if (patch.status && patch.status !== order.status) {
    nextHistory.push({
      status: patch.status,
      at: new Date().toISOString(),
      by: actor.email,
      ...(patch.note ? { note: sanitizePlainText(patch.note, 120) } : {}),
    });
  }
  const boundedHistory = nextHistory.slice(-20);

  try {
    await updateDoc(doc(db, 'orders', order.id), {
      status: nextStatus,
      paymentStatus: patch.paymentStatus ?? order.paymentStatus,
      ...(patch.paymentRef !== undefined ? { paymentRef: sanitizePlainText(patch.paymentRef, 100) } : {}),
      ...(patch.assignedDeliveryName !== undefined
        ? { assignedDeliveryName: sanitizePlainText(patch.assignedDeliveryName, 100) }
        : {}),
      ...(patch.assignedDeliveryPhone !== undefined
        ? { assignedDeliveryPhone: sanitizePlainText(patch.assignedDeliveryPhone, 20) }
        : {}),
      statusHistory: boundedHistory,
      updatedAt: serverTimestamp(),
    });

    if (patch.paymentStatus && patch.paymentStatus !== order.paymentStatus) {
      const payId = `pay-${order.id}`;
      await setDoc(doc(db, 'payments', payId), {
        id: payId,
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId: order.userId,
        method: order.paymentMethod,
        amount: order.total,
        referenceNote: sanitizePlainText(patch.paymentRef || order.paymentRef || '', 200),
        status: patch.paymentStatus,
        recordedBy: actor.email,
        recordedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await logAdminActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPDATE_ORDER',
      entityType: 'orders',
      entityId: order.id,
      summary: `Updated ${order.orderNumber}: status=${nextStatus}, payment=${patch.paymentStatus ?? order.paymentStatus}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    throw err;
  }
}

export async function cancelOwnNewOrder(
  order: CloudOrder,
  userEmail: string
): Promise<void> {
  const nextHistory = [
    ...(order.statusHistory || []),
    { status: 'cancelled' as const, at: new Date().toISOString(), by: userEmail, note: 'Cancelled by customer' },
  ].slice(-20);
  try {
    await updateDoc(doc(db, 'orders', order.id), {
      status: 'cancelled',
      statusHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    throw err;
  }
}

export async function saveStoreSettings(
  settings: Omit<StoreSettingsConfig, 'updatedAt'>,
  actor: { uid: string; email: string }
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      ...settings,
      coupons: settings.coupons.slice(0, 15),
      onlinePaymentsEnabled: false,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPDATE_SETTINGS',
      entityType: 'settings',
      entityId: 'store',
      summary: `Updated delivery fees (₹${settings.defaultDeliveryCharge}, free above ₹${settings.freeDeliveryAbove}) and ${settings.coupons.length} coupons.`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/store');
    throw err;
  }
}

export async function saveDeliverySlot(
  slot: Omit<DeliverySlotConfig, 'updatedAt'>,
  actor: { uid: string; email: string }
): Promise<void> {
  try {
    await setDoc(doc(db, 'deliverySlots', slot.id), {
      ...slot,
      areas: slot.areas.slice(0, 25),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPSERT_SLOT',
      entityType: 'deliverySlots',
      entityId: slot.id,
      summary: `Updated slot ${slot.labelEn} (${slot.areas.length} areas, ₹${slot.charge}).`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `deliverySlots/${slot.id}`);
    throw err;
  }
}

export async function saveSecurityPinConfig(
  config: Omit<SecuritySettingsConfig, 'updatedAt' | 'updatedBy'>,
  actor: { uid: string; email: string }
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'security'), {
      ...config,
      updatedBy: actor.email,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPDATE_SECURITY_PIN',
      entityType: 'settings',
      entityId: 'security',
      summary: config.pinEnabled ? 'Enabled extra Admin PIN convenience lock.' : 'Disabled extra Admin PIN lock.',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/security');
    throw err;
  }
}

export async function fetchSecurityPinConfig(): Promise<SecuritySettingsConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'security'));
    return snap.exists() ? (snap.data() as SecuritySettingsConfig) : null;
  } catch {
    return null;
  }
}

export async function saveUserAddress(userId: string, address: Omit<SavedAddress, 'createdAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'users', userId, 'addresses', address.id), {
      ...address,
      label: sanitizePlainText(address.label, 40),
      recipientName: sanitizePlainText(address.recipientName, 100),
      phone: sanitizePlainText(address.phone, 20),
      street: sanitizePlainText(address.street, 250),
      area: sanitizePlainText(address.area, 100),
      ...(address.landmark ? { landmark: sanitizePlainText(address.landmark, 120) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/addresses/${address.id}`);
    throw err;
  }
}

export async function deleteUserAddress(userId: string, addressId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'addresses', addressId));
}

export async function toggleUserFavorite(userId: string, productId: string, sku: string, isFav: boolean): Promise<void> {
  const ref = doc(db, 'users', userId, 'favorites', productId);
  if (isFav) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, {
      productId,
      sku: sanitizePlainText(sku, 40),
      createdAt: serverTimestamp(),
    });
  }
}

export async function submitDeletionRequest(userId: string, email: string, reason: string): Promise<void> {
  const id = generateSafeId('del');
  await setDoc(doc(db, 'deletionRequests', id), {
    id,
    userId,
    email: sanitizePlainText(email, 180),
    reason: sanitizePlainText(reason || 'Customer requested account deletion', 400),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'users', userId), {
    deletionRequested: true,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function updateDeletionRequestStatus(
  id: string,
  status: 'pending' | 'reviewed' | 'completed',
  actor: { uid: string; email: string }
): Promise<void> {
  await updateDoc(doc(db, 'deletionRequests', id), {
    status,
    updatedAt: serverTimestamp(),
  });
  await logAdminActivity({
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'UPDATE_DELETION_REQUEST',
    entityType: 'deletionRequests',
    entityId: id,
    summary: `Marked deletion request ${id} as ${status}`,
  });
}

export async function grantAdminRole(
  targetUid: string,
  email: string,
  displayName: string,
  role: 'owner' | 'manager' | 'staff',
  actor: { uid: string; email: string }
): Promise<void> {
  const cleanUid = targetUid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanUid) throw new Error('Valid Firebase UID is required.');
  await setDoc(doc(db, 'admins', cleanUid), {
    uid: cleanUid,
    email: sanitizePlainText(email, 180),
    displayName: sanitizePlainText(displayName, 120),
    role,
    active: true,
    grantedBy: actor.email,
    grantedAt: serverTimestamp(),
  });
  await logAdminActivity({
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'GRANT_ADMIN',
    entityType: 'admins',
    entityId: cleanUid,
    summary: `Granted ${role} admin access to ${email}`,
  });
}
