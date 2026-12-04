import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { STARTER_PRODUCTS } from '../data/starterProducts';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase';
import {
  clampNumber,
  clampString,
  createCostDoc,
  createProductDoc,
  createQuoteDoc,
  createSaleDoc,
  deleteCostDoc,
  deleteProductDoc,
  deleteQuoteDoc,
  deleteSaleDoc,
  sanitizeDate,
  subscribeToUserCosts,
  subscribeToUserProducts,
  subscribeToUserQuotes,
  subscribeToUserSales,
  updateCostDoc,
  updateProductDoc,
  updateSaleDoc,
} from '../services/firestoreRepository';
import {
  COST_CATEGORIES,
  PRODUCT_AVAILABILITIES,
  PRODUCT_CATEGORIES,
  type CartItem,
  type CostRecord,
  type NewCostPayload,
  type NewProductPayload,
  type NewQuotePayload,
  type NewSalePayload,
  type OrderDeliveryMethod,
  type ProductRecord,
  type QuoteRecord,
  type SaleRecord,
  type StoreOrder,
  type StoreOrderItem,
} from '../types/domain';

const STORAGE_KEYS = {
  sales: 'kurogane_3d_sales_v1',
  costs: 'kurogane_3d_costs_v1',
  quotes: 'kurogane_3d_quotes_v1',
  products: 'kurogane_3d_products_v1',
  cart: 'kurogane_3d_cart_v1',
  orders: 'kurogane_3d_orders_v1',
} as const;

function readLocalList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readLocalProducts(): ProductRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.products);
    if (raw === null) {
      localStorage.setItem(
        STORAGE_KEYS.products,
        JSON.stringify(STARTER_PRODUCTS)
      );
      return STARTER_PRODUCTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return STARTER_PRODUCTS;
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function createLocalId(prefix = 'local'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function useWorkspaceStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [sales, setSales] = useState<SaleRecord[]>(() =>
    readLocalList<SaleRecord>(STORAGE_KEYS.sales)
  );
  const [costs, setCosts] = useState<CostRecord[]>(() =>
    readLocalList<CostRecord>(STORAGE_KEYS.costs)
  );
  const [quotes, setQuotes] = useState<QuoteRecord[]>(() =>
    readLocalList<QuoteRecord>(STORAGE_KEYS.quotes)
  );
  const [products, setProducts] = useState<ProductRecord[]>(() =>
    readLocalProducts()
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readLocalList<CartItem>(STORAGE_KEYS.cart)
  );
  const [orders, setOrders] = useState<StoreOrder[]>(() =>
    readLocalList<StoreOrder>(STORAGE_KEYS.orders)
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setSales(readLocalList<SaleRecord>(STORAGE_KEYS.sales));
        setCosts(readLocalList<CostRecord>(STORAGE_KEYS.costs));
        setQuotes(readLocalList<QuoteRecord>(STORAGE_KEYS.quotes));
        setProducts(readLocalProducts());
        setLoadingData(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    setLoadingData(true);
    let salesDone = false;
    let costsDone = false;
    let quotesDone = false;
    let productsDone = false;

    const markReady = () => {
      if (salesDone && costsDone && quotesDone && productsDone) {
        setLoadingData(false);
      }
    };

    const unsubSales = subscribeToUserSales(user.uid, (list) => {
      setSales(list);
      salesDone = true;
      markReady();
    });

    const unsubCosts = subscribeToUserCosts(user.uid, (list) => {
      setCosts(list);
      costsDone = true;
      markReady();
    });

    const unsubQuotes = subscribeToUserQuotes(user.uid, (list) => {
      setQuotes(list);
      quotesDone = true;
      markReady();
    });

    const unsubProducts = subscribeToUserProducts(user.uid, (list) => {
      setProducts(list);
      productsDone = true;
      markReady();
    });

    return () => {
      unsubSales();
      unsubCosts();
      unsubQuotes();
      unsubProducts();
    };
  }, [authReady, user]);

  const handleLogin = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'No se pudo iniciar sesión.'
      );
    }
  }, []);

  const handleLogout = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutUser();
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'No se pudo cerrar sesión.'
      );
    }
  }, []);

  const addSale = useCallback(
    async (payload: NewSalePayload) => {
      const name = clampString(payload.name, 140);
      if (!name) throw new Error('El nombre de la venta es obligatorio.');

      if (user) {
        await createSaleDoc(user.uid, payload);
        return;
      }

      const record: SaleRecord = {
        id: createLocalId(),
        userId: 'local',
        name,
        date: sanitizeDate(payload.date),
        price: clampNumber(payload.price, 0, 100000000),
        ivaRate: clampNumber(payload.ivaRate, 0, 100),
        ivaAmount: clampNumber(payload.ivaAmount, 0, 100000000),
        productionCost: clampNumber(payload.productionCost, 0, 100000000),
        notes: clampString(payload.notes ?? '', 300),
        createdAtMs: Date.now(),
      };
      setSales((prev) => {
        const next = [record, ...prev].sort((a, b) =>
          b.date !== a.date
            ? b.date.localeCompare(a.date)
            : b.createdAtMs - a.createdAtMs
        );
        writeLocalList(STORAGE_KEYS.sales, next);
        return next;
      });
    },
    [user]
  );

  const updateSale = useCallback(
    async (id: string, payload: NewSalePayload) => {
      const name = clampString(payload.name, 140);
      if (!name) throw new Error('El nombre de la venta es obligatorio.');

      if (user) {
        await updateSaleDoc(user.uid, id, payload);
        return;
      }

      setSales((prev) => {
        const next = prev
          .map((item) =>
            item.id === id
              ? {
                  ...item,
                  name,
                  date: sanitizeDate(payload.date),
                  price: clampNumber(payload.price, 0, 100000000),
                  ivaRate: clampNumber(payload.ivaRate, 0, 100),
                  ivaAmount: clampNumber(payload.ivaAmount, 0, 100000000),
                  productionCost: clampNumber(
                    payload.productionCost,
                    0,
                    100000000
                  ),
                  notes: clampString(payload.notes ?? '', 300),
                }
              : item
          )
          .sort((a, b) =>
            b.date !== a.date
              ? b.date.localeCompare(a.date)
              : b.createdAtMs - a.createdAtMs
          );
        writeLocalList(STORAGE_KEYS.sales, next);
        return next;
      });
    },
    [user]
  );

  const deleteSale = useCallback(
    async (id: string) => {
      if (user) {
        await deleteSaleDoc(user.uid, id);
        return;
      }
      setSales((prev) => {
        const next = prev.filter((item) => item.id !== id);
        writeLocalList(STORAGE_KEYS.sales, next);
        return next;
      });
    },
    [user]
  );

  const addCost = useCallback(
    async (payload: NewCostPayload) => {
      const name = clampString(payload.name, 140);
      if (!name) throw new Error('El nombre del costo es obligatorio.');

      if (user) {
        await createCostDoc(user.uid, payload);
        return;
      }

      const category = COST_CATEGORIES.includes(payload.category)
        ? payload.category
        : 'Otros';
      const record: CostRecord = {
        id: createLocalId(),
        userId: 'local',
        name,
        date: sanitizeDate(payload.date),
        amount: clampNumber(payload.amount, 0, 100000000),
        category,
        notes: clampString(payload.notes ?? '', 300),
        createdAtMs: Date.now(),
      };
      setCosts((prev) => {
        const next = [record, ...prev].sort((a, b) =>
          b.date !== a.date
            ? b.date.localeCompare(a.date)
            : b.createdAtMs - a.createdAtMs
        );
        writeLocalList(STORAGE_KEYS.costs, next);
        return next;
      });
    },
    [user]
  );

  const updateCost = useCallback(
    async (id: string, payload: NewCostPayload) => {
      const name = clampString(payload.name, 140);
      if (!name) throw new Error('El nombre del costo es obligatorio.');

      if (user) {
        await updateCostDoc(user.uid, id, payload);
        return;
      }

      const category = COST_CATEGORIES.includes(payload.category)
        ? payload.category
        : 'Otros';
      setCosts((prev) => {
        const next = prev
          .map((item) =>
            item.id === id
              ? {
                  ...item,
                  name,
                  date: sanitizeDate(payload.date),
                  amount: clampNumber(payload.amount, 0, 100000000),
                  category,
                  notes: clampString(payload.notes ?? '', 300),
                }
              : item
          )
          .sort((a, b) =>
            b.date !== a.date
              ? b.date.localeCompare(a.date)
              : b.createdAtMs - a.createdAtMs
          );
        writeLocalList(STORAGE_KEYS.costs, next);
        return next;
      });
    },
    [user]
  );

  const deleteCost = useCallback(
    async (id: string) => {
      if (user) {
        await deleteCostDoc(user.uid, id);
        return;
      }
      setCosts((prev) => {
        const next = prev.filter((item) => item.id !== id);
        writeLocalList(STORAGE_KEYS.costs, next);
        return next;
      });
    },
    [user]
  );

  const addQuote = useCallback(
    async (payload: NewQuotePayload) => {
      if (user) {
        await createQuoteDoc(user.uid, payload);
        return;
      }

      const record: QuoteRecord = {
        id: createLocalId(),
        userId: 'local',
        name: clampString(payload.name || 'Pieza sin nombre', 140),
        material: clampString(payload.material || 'PLA', 40),
        weightGrams: clampNumber(payload.weightGrams, 0, 100000000),
        filamentPricePerKg: clampNumber(
          payload.filamentPricePerKg,
          0,
          100000000
        ),
        wastePercent: clampNumber(payload.wastePercent, 0, 500),
        printMinutes: clampNumber(payload.printMinutes, 0, 100000),
        machineRatePerHour: clampNumber(
          payload.machineRatePerHour,
          0,
          100000000
        ),
        extraCost: clampNumber(payload.extraCost, 0, 100000000),
        failurePercent: clampNumber(payload.failurePercent, 0, 500),
        marginPercent: clampNumber(payload.marginPercent, 0, 5000),
        ivaPercent: clampNumber(payload.ivaPercent, 0, 100),
        commissionPercent: clampNumber(payload.commissionPercent, 0, 100),
        quantity: clampNumber(payload.quantity, 1, 100000),
        totalCost: clampNumber(payload.totalCost, 0, 100000000),
        suggestedPrice: clampNumber(payload.suggestedPrice, 0, 100000000),
        createdAtMs: Date.now(),
      };
      setQuotes((prev) => {
        const next = [record, ...prev];
        writeLocalList(STORAGE_KEYS.quotes, next);
        return next;
      });
    },
    [user]
  );

  const deleteQuote = useCallback(
    async (id: string) => {
      if (user) {
        await deleteQuoteDoc(user.uid, id);
        return;
      }
      setQuotes((prev) => {
        const next = prev.filter((item) => item.id !== id);
        writeLocalList(STORAGE_KEYS.quotes, next);
        return next;
      });
    },
    [user]
  );

  const addProduct = useCallback(
    async (payload: NewProductPayload) => {
      const title = clampString(payload.title, 140);
      if (!title) throw new Error('El título de la publicación es obligatorio.');

      if (user) {
        await createProductDoc(user.uid, payload);
        return;
      }

      const category = PRODUCT_CATEGORIES.includes(payload.category)
        ? payload.category
        : 'Decoración';
      const availability = PRODUCT_AVAILABILITIES.includes(payload.availability)
        ? payload.availability
        : 'En stock';
      const now = Date.now();
      const record: ProductRecord = {
        id: createLocalId('prod'),
        userId: 'local',
        title,
        description: clampString(payload.description, 600),
        category,
        material: clampString(payload.material || 'PLA', 40),
        price: clampNumber(payload.price, 0, 100000000),
        productionCost: clampNumber(payload.productionCost, 0, 100000000),
        weightGrams: clampNumber(payload.weightGrams, 0, 100000000),
        printMinutes: clampNumber(payload.printMinutes, 0, 100000),
        leadTime: clampString(payload.leadTime || '24-48 hs', 60),
        availability,
        colors: payload.colors
          .map((c) => clampString(c, 32))
          .filter(Boolean)
          .slice(0, 8),
        imageUrl: payload.imageUrl.trim().slice(0, 450000),
        badge: clampString(payload.badge, 32),
        published: Boolean(payload.published),
        featured: Boolean(payload.featured),
        createdAtMs: now,
        updatedAtMs: now,
      };
      setProducts((prev) => {
        const next = [record, ...prev];
        writeLocalList(STORAGE_KEYS.products, next);
        return next;
      });
    },
    [user]
  );

  const updateProduct = useCallback(
    async (id: string, payload: NewProductPayload) => {
      const title = clampString(payload.title, 140);
      if (!title) throw new Error('El título de la publicación es obligatorio.');

      if (user) {
        await updateProductDoc(id, payload);
        return;
      }

      const category = PRODUCT_CATEGORIES.includes(payload.category)
        ? payload.category
        : 'Decoración';
      const availability = PRODUCT_AVAILABILITIES.includes(payload.availability)
        ? payload.availability
        : 'En stock';

      setProducts((prev) => {
        const next = prev.map((item) =>
          item.id === id
            ? {
                ...item,
                title,
                description: clampString(payload.description, 600),
                category,
                material: clampString(payload.material || 'PLA', 40),
                price: clampNumber(payload.price, 0, 100000000),
                productionCost: clampNumber(
                  payload.productionCost,
                  0,
                  100000000
                ),
                weightGrams: clampNumber(payload.weightGrams, 0, 100000000),
                printMinutes: clampNumber(payload.printMinutes, 0, 100000),
                leadTime: clampString(payload.leadTime || '24-48 hs', 60),
                availability,
                colors: payload.colors
                  .map((c) => clampString(c, 32))
                  .filter(Boolean)
                  .slice(0, 8),
                imageUrl: payload.imageUrl.trim().slice(0, 450000),
                badge: clampString(payload.badge, 32),
                published: Boolean(payload.published),
                featured: Boolean(payload.featured),
                updatedAtMs: Date.now(),
              }
            : item
        );
        writeLocalList(STORAGE_KEYS.products, next);
        return next;
      });
    },
    [user]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      if (user) {
        await deleteProductDoc(id);
        return;
      }
      setProducts((prev) => {
        const next = prev.filter((item) => item.id !== id);
        writeLocalList(STORAGE_KEYS.products, next);
        return next;
      });
    },
    [user]
  );

  const seedStarterProducts = useCallback(async () => {
    if (user) {
      for (const p of STARTER_PRODUCTS) {
        await createProductDoc(user.uid, {
          title: p.title,
          description: p.description,
          category: p.category,
          material: p.material,
          price: p.price,
          productionCost: p.productionCost,
          weightGrams: p.weightGrams,
          printMinutes: p.printMinutes,
          leadTime: p.leadTime,
          availability: p.availability,
          colors: p.colors,
          imageUrl: p.imageUrl,
          badge: p.badge,
          published: p.published,
          featured: p.featured,
        });
      }
      return;
    }

    setProducts(STARTER_PRODUCTS);
    writeLocalList(STORAGE_KEYS.products, STARTER_PRODUCTS);
  }, [user]);

  const addToCart = useCallback(
    (productId: string, color: string, quantity = 1) => {
      const safeQty = Math.max(1, Math.round(quantity));
      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (item) => item.productId === productId && item.color === color
        );
        let next: CartItem[];
        if (existingIdx >= 0) {
          next = prev.map((item, idx) =>
            idx === existingIdx
              ? { ...item, quantity: item.quantity + safeQty }
              : item
          );
        } else {
          next = [...prev, { productId, color, quantity: safeQty }];
        }
        writeLocalList(STORAGE_KEYS.cart, next);
        return next;
      });
    },
    []
  );

  const updateCartQuantity = useCallback(
    (productId: string, color: string, quantity: number) => {
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter(
                (i) => !(i.productId === productId && i.color === color)
              )
            : prev.map((i) =>
                i.productId === productId && i.color === color
                  ? { ...i, quantity: Math.round(quantity) }
                  : i
              );
        writeLocalList(STORAGE_KEYS.cart, next);
        return next;
      });
    },
    []
  );

  const removeFromCart = useCallback((productId: string, color: string) => {
    setCart((prev) => {
      const next = prev.filter(
        (i) => !(i.productId === productId && i.color === color)
      );
      writeLocalList(STORAGE_KEYS.cart, next);
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    writeLocalList(STORAGE_KEYS.cart, []);
  }, []);

  const placeOrder = useCallback(
    (payload: {
      customerName: string;
      customerContact: string;
      deliveryMethod: OrderDeliveryMethod;
      notes: string;
      items: StoreOrderItem[];
    }): StoreOrder => {
      const total = payload.items.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      );
      const totalCost = payload.items.reduce(
        (sum, item) => sum + item.unitCost * item.quantity,
        0
      );
      const order: StoreOrder = {
        id: `KRG-${String(Date.now()).slice(-6)}`,
        customerName: clampString(payload.customerName, 120),
        customerContact: clampString(payload.customerContact, 120),
        deliveryMethod: payload.deliveryMethod,
        notes: clampString(payload.notes, 300),
        items: payload.items,
        total,
        totalCost,
        status: 'Pendiente',
        createdAtMs: Date.now(),
      };
      setOrders((prev) => {
        const next = [order, ...prev];
        writeLocalList(STORAGE_KEYS.orders, next);
        return next;
      });
      clearCart();
      return order;
    },
    [clearCart]
  );

  const markOrderRegistered = useCallback((orderId: string) => {
    setOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId ? { ...o, status: 'Registrado en cuentas' as const } : o
      );
      writeLocalList(STORAGE_KEYS.orders, next);
      return next;
    });
  }, []);

  const deleteOrder = useCallback((orderId: string) => {
    setOrders((prev) => {
      const next = prev.filter((o) => o.id !== orderId);
      writeLocalList(STORAGE_KEYS.orders, next);
      return next;
    });
  }, []);

  return {
    user,
    authReady,
    loadingData,
    authError,
    sales,
    costs,
    quotes,
    products,
    cart,
    orders,
    handleLogin,
    handleLogout,
    addSale,
    updateSale,
    deleteSale,
    addCost,
    updateCost,
    deleteCost,
    addQuote,
    deleteQuote,
    addProduct,
    updateProduct,
    deleteProduct,
    seedStarterProducts,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    markOrderRegistered,
    deleteOrder,
  };
}
