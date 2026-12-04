import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getTodayDateString } from '../lib/formatters';
import {
  COST_CATEGORIES,
  PRODUCT_AVAILABILITIES,
  PRODUCT_CATEGORIES,
  type CostCategory,
  type CostRecord,
  type NewCostPayload,
  type NewProductPayload,
  type NewQuotePayload,
  type NewSalePayload,
  type ProductAvailability,
  type ProductCategory,
  type ProductRecord,
  type QuoteRecord,
  type SaleRecord,
} from '../types/domain';

export function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value * 100) / 100));
}

export function sanitizeDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : getTodayDateString();
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function subscribeToUserSales(
  userId: string,
  onData: (sales: SaleRecord[]) => void
): Unsubscribe {
  const path = `users/${userId}/sales`;
  const q = query(collection(db, path), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: SaleRecord[] = snapshot.docs.map((snap) => {
        const data = snap.data();
        return {
          id: snap.id,
          userId: String(data.userId ?? userId),
          name: String(data.name ?? ''),
          date: String(data.date ?? ''),
          price: Number(data.price ?? 0),
          ivaRate: Number(data.ivaRate ?? 0),
          ivaAmount: Number(data.ivaAmount ?? 0),
          productionCost: Number(data.productionCost ?? 0),
          notes: String(data.notes ?? ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      list.sort((a, b) =>
        b.date !== a.date
          ? b.date.localeCompare(a.date)
          : b.createdAtMs - a.createdAtMs
      );
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeToUserCosts(
  userId: string,
  onData: (costs: CostRecord[]) => void
): Unsubscribe {
  const path = `users/${userId}/costs`;
  const q = query(collection(db, path), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: CostRecord[] = snapshot.docs.map((snap) => {
        const data = snap.data();
        const rawCategory = String(data.category ?? 'Otros') as CostCategory;
        const category = COST_CATEGORIES.includes(rawCategory)
          ? rawCategory
          : 'Otros';
        return {
          id: snap.id,
          userId: String(data.userId ?? userId),
          name: String(data.name ?? ''),
          date: String(data.date ?? ''),
          amount: Number(data.amount ?? 0),
          category,
          notes: String(data.notes ?? ''),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      list.sort((a, b) =>
        b.date !== a.date
          ? b.date.localeCompare(a.date)
          : b.createdAtMs - a.createdAtMs
      );
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeToUserQuotes(
  userId: string,
  onData: (quotes: QuoteRecord[]) => void
): Unsubscribe {
  const path = `users/${userId}/quotes`;
  const q = query(collection(db, path), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: QuoteRecord[] = snapshot.docs.map((snap) => {
        const data = snap.data();
        return {
          id: snap.id,
          userId: String(data.userId ?? userId),
          name: String(data.name ?? ''),
          material: String(data.material ?? 'PLA'),
          weightGrams: Number(data.weightGrams ?? 0),
          filamentPricePerKg: Number(data.filamentPricePerKg ?? 0),
          wastePercent: Number(data.wastePercent ?? 0),
          printMinutes: Number(data.printMinutes ?? 0),
          machineRatePerHour: Number(data.machineRatePerHour ?? 0),
          extraCost: Number(data.extraCost ?? 0),
          failurePercent: Number(data.failurePercent ?? 0),
          marginPercent: Number(data.marginPercent ?? 0),
          ivaPercent: Number(data.ivaPercent ?? 0),
          commissionPercent: Number(data.commissionPercent ?? 0),
          quantity: Number(data.quantity ?? 1),
          totalCost: Number(data.totalCost ?? 0),
          suggestedPrice: Number(data.suggestedPrice ?? 0),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createSaleDoc(
  userId: string,
  payload: NewSalePayload
): Promise<void> {
  const path = `users/${userId}/sales`;
  try {
    await addDoc(collection(db, path), {
      userId,
      name: clampString(payload.name, 140),
      date: sanitizeDate(payload.date),
      price: clampNumber(payload.price, 0, 100000000),
      ivaRate: clampNumber(payload.ivaRate, 0, 100),
      ivaAmount: clampNumber(payload.ivaAmount, 0, 100000000),
      productionCost: clampNumber(payload.productionCost, 0, 100000000),
      notes: clampString(payload.notes ?? '', 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSaleDoc(
  userId: string,
  saleId: string,
  payload: NewSalePayload
): Promise<void> {
  const path = `users/${userId}/sales/${saleId}`;
  try {
    await updateDoc(doc(db, `users/${userId}/sales`, saleId), {
      name: clampString(payload.name, 140),
      date: sanitizeDate(payload.date),
      price: clampNumber(payload.price, 0, 100000000),
      ivaRate: clampNumber(payload.ivaRate, 0, 100),
      ivaAmount: clampNumber(payload.ivaAmount, 0, 100000000),
      productionCost: clampNumber(payload.productionCost, 0, 100000000),
      notes: clampString(payload.notes ?? '', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSaleDoc(
  userId: string,
  saleId: string
): Promise<void> {
  const path = `users/${userId}/sales/${saleId}`;
  try {
    await deleteDoc(doc(db, `users/${userId}/sales`, saleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCostDoc(
  userId: string,
  payload: NewCostPayload
): Promise<void> {
  const path = `users/${userId}/costs`;
  const category = COST_CATEGORIES.includes(payload.category)
    ? payload.category
    : 'Otros';
  try {
    await addDoc(collection(db, path), {
      userId,
      name: clampString(payload.name, 140),
      date: sanitizeDate(payload.date),
      amount: clampNumber(payload.amount, 0, 100000000),
      category,
      notes: clampString(payload.notes ?? '', 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCostDoc(
  userId: string,
  costId: string,
  payload: NewCostPayload
): Promise<void> {
  const path = `users/${userId}/costs/${costId}`;
  const category = COST_CATEGORIES.includes(payload.category)
    ? payload.category
    : 'Otros';
  try {
    await updateDoc(doc(db, `users/${userId}/costs`, costId), {
      name: clampString(payload.name, 140),
      date: sanitizeDate(payload.date),
      amount: clampNumber(payload.amount, 0, 100000000),
      category,
      notes: clampString(payload.notes ?? '', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCostDoc(
  userId: string,
  costId: string
): Promise<void> {
  const path = `users/${userId}/costs/${costId}`;
  try {
    await deleteDoc(doc(db, `users/${userId}/costs`, costId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createQuoteDoc(
  userId: string,
  payload: NewQuotePayload
): Promise<void> {
  const path = `users/${userId}/quotes`;
  try {
    await addDoc(collection(db, path), {
      userId,
      name: clampString(payload.name || 'Pieza sin nombre', 140),
      material: clampString(payload.material || 'PLA', 40),
      weightGrams: clampNumber(payload.weightGrams, 0, 100000000),
      filamentPricePerKg: clampNumber(payload.filamentPricePerKg, 0, 100000000),
      wastePercent: clampNumber(payload.wastePercent, 0, 500),
      printMinutes: clampNumber(payload.printMinutes, 0, 100000),
      machineRatePerHour: clampNumber(payload.machineRatePerHour, 0, 100000000),
      extraCost: clampNumber(payload.extraCost, 0, 100000000),
      failurePercent: clampNumber(payload.failurePercent, 0, 500),
      marginPercent: clampNumber(payload.marginPercent, 0, 5000),
      ivaPercent: clampNumber(payload.ivaPercent, 0, 100),
      commissionPercent: clampNumber(payload.commissionPercent, 0, 100),
      quantity: clampNumber(payload.quantity, 1, 100000),
      totalCost: clampNumber(payload.totalCost, 0, 100000000),
      suggestedPrice: clampNumber(payload.suggestedPrice, 0, 100000000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteQuoteDoc(
  userId: string,
  quoteId: string
): Promise<void> {
  const path = `users/${userId}/quotes/${quoteId}`;
  try {
    await deleteDoc(doc(db, `users/${userId}/quotes`, quoteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeColors(colors: string[]): string[] {
  return colors
    .map((c) => clampString(c, 32))
    .filter(Boolean)
    .slice(0, 8);
}

export function subscribeToUserProducts(
  userId: string,
  onData: (products: ProductRecord[]) => void
): Unsubscribe {
  const path = 'products';
  const q = query(collection(db, path), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ProductRecord[] = snapshot.docs.map((snap) => {
        const data = snap.data();
        const rawCategory = String(data.category ?? 'Decoración') as ProductCategory;
        const category = PRODUCT_CATEGORIES.includes(rawCategory)
          ? rawCategory
          : 'Decoración';
        const rawAvail = String(
          data.availability ?? 'En stock'
        ) as ProductAvailability;
        const availability = PRODUCT_AVAILABILITIES.includes(rawAvail)
          ? rawAvail
          : 'En stock';
        const colors = Array.isArray(data.colors)
          ? data.colors.map((c) => String(c))
          : [];

        return {
          id: snap.id,
          userId: String(data.userId ?? userId),
          title: String(data.title ?? ''),
          description: String(data.description ?? ''),
          category,
          material: String(data.material ?? 'PLA'),
          price: Number(data.price ?? 0),
          productionCost: Number(data.productionCost ?? 0),
          weightGrams: Number(data.weightGrams ?? 0),
          printMinutes: Number(data.printMinutes ?? 0),
          leadTime: String(data.leadTime ?? '24-48 hs'),
          availability,
          colors,
          imageUrl: String(data.imageUrl ?? ''),
          badge: String(data.badge ?? ''),
          published: Boolean(data.published ?? true),
          featured: Boolean(data.featured ?? false),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createProductDoc(
  userId: string,
  payload: NewProductPayload
): Promise<void> {
  const path = 'products';
  const category = PRODUCT_CATEGORIES.includes(payload.category)
    ? payload.category
    : 'Decoración';
  const availability = PRODUCT_AVAILABILITIES.includes(payload.availability)
    ? payload.availability
    : 'En stock';

  try {
    await addDoc(collection(db, path), {
      userId,
      title: clampString(payload.title, 140),
      description: clampString(payload.description, 600),
      category,
      material: clampString(payload.material || 'PLA', 40),
      price: clampNumber(payload.price, 0, 100000000),
      productionCost: clampNumber(payload.productionCost, 0, 100000000),
      weightGrams: clampNumber(payload.weightGrams, 0, 100000000),
      printMinutes: clampNumber(payload.printMinutes, 0, 100000),
      leadTime: clampString(payload.leadTime || '24-48 hs', 60),
      availability,
      colors: sanitizeColors(payload.colors),
      imageUrl: payload.imageUrl.trim().slice(0, 450000),
      badge: clampString(payload.badge, 32),
      published: Boolean(payload.published),
      featured: Boolean(payload.featured),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductDoc(
  productId: string,
  payload: NewProductPayload
): Promise<void> {
  const path = `products/${productId}`;
  const category = PRODUCT_CATEGORIES.includes(payload.category)
    ? payload.category
    : 'Decoración';
  const availability = PRODUCT_AVAILABILITIES.includes(payload.availability)
    ? payload.availability
    : 'En stock';

  try {
    await updateDoc(doc(db, 'products', productId), {
      title: clampString(payload.title, 140),
      description: clampString(payload.description, 600),
      category,
      material: clampString(payload.material || 'PLA', 40),
      price: clampNumber(payload.price, 0, 100000000),
      productionCost: clampNumber(payload.productionCost, 0, 100000000),
      weightGrams: clampNumber(payload.weightGrams, 0, 100000000),
      printMinutes: clampNumber(payload.printMinutes, 0, 100000),
      leadTime: clampString(payload.leadTime || '24-48 hs', 60),
      availability,
      colors: sanitizeColors(payload.colors),
      imageUrl: payload.imageUrl.trim().slice(0, 450000),
      badge: clampString(payload.badge, 32),
      published: Boolean(payload.published),
      featured: Boolean(payload.featured),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
