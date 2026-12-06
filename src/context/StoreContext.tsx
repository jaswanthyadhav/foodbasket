import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PRODUCTS,
} from '../data/seedCatalog';
import {
  getEffectivePrice,
  type Address,
  type AppNotification,
  type CartEntry,
  type Category,
  type Coupon,
  type FulfillmentType,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PageView,
  type PaymentConfig,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
  type Review,
  type StoreSettings,
  type ToastMessage,
  type UserProfile,
} from '../types/store';

const GUEST_CART_KEY = 'fb_puttur_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'fb_puttur_guest_wishlist_v1';

function sanitizeId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `id-${Date.now()}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean as Partial<T>;
}

interface StoreContextValue {
  // Navigation
  page: PageView;
  setPage: (next: PageView) => void;
  selectedProductId: string | null;
  openProduct: (productId: string) => void;
  selectedCategoryId: string | null;
  openCategory: (categoryId: string | null) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;

  // Auth
  user: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;

  // Live Data
  storeSettings: StoreSettings;
  categories: Category[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  cart: CartEntry[];
  wishlist: string[];
  addresses: Address[];
  orders: Order[];
  allOrders: Order[];
  allUsers: UserProfile[];
  notifications: AppNotification[];
  paymentConfig: PaymentConfig;
  catalogLoaded: boolean;
  usingPreviewSeed: boolean;

  // Cart & Wishlist Actions
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateCartQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  cartCount: number;
  cartSubtotal: number;
  cartSavings: number;

  // Customer Actions
  saveAddress: (addr: Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteAddress: (addressId: string) => Promise<void>;
  submitReview: (productId: string, rating: number, comment: string) => Promise<void>;
  placeOrder: (params: {
    customerName: string;
    customerPhone: string;
    fulfillmentType: FulfillmentType;
    deliveryAddress?: string;
    landmark?: string;
    pincode?: string;
    couponCode?: string;
    discountAmount: number;
    deliveryCharge: number;
    paymentMethod: PaymentMethod;
    paymentStatus?: PaymentStatus;
    paymentRef?: string;
    notes?: string;
  }) => Promise<Order>;
  cancelCustomerOrder: (orderId: string, reason: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;

  // Admin Actions
  seedSampleCatalogToFirestore: () => Promise<void>;
  saveStoreSettings: (next: Partial<StoreSettings>) => Promise<void>;
  saveCategory: (cat: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveProduct: (prod: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  updateOrderAdmin: (
    orderId: string,
    updates: Partial<Pick<Order, 'status' | 'paymentStatus' | 'paymentRef' | 'cancelReason' | 'notes'>>,
  ) => Promise<void>;
  saveCoupon: (coupon: Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;
  updateUserStatusAdmin: (uid: string, status: 'active' | 'suspended') => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [page, setPageState] = useState<PageView>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [firestoreCategories, setFirestoreCategories] = useState<Category[]>([]);
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [firestoreCoupons, setFirestoreCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      return raw ? (JSON.parse(raw) as CartEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>({
    razorpayConfigured: false,
    razorpayKeyId: null,
    mode: 'unconfigured',
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const autoSeededRef = useRef(false);

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setPage = useCallback((next: PageView) => {
    setPageState(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openProduct = useCallback((productId: string) => {
    setSelectedProductId(productId);
    setPageState('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openCategory = useCallback((categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    setPageState('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Fetch server-side payment config status (never exposes secrets)
  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PaymentConfig | null) => {
        if (active && data) {
          setPaymentConfig(data);
        }
      })
      .catch(() => {
        // Keep safe defaults
      });
    return () => {
      active = false;
    };
  }, []);

  // Auth listener + user profile & admin bootstrap
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
        setIsAdmin(false);
        setAddresses([]);
        setOrders([]);
        setAllOrders([]);
        setAllUsers([]);
        setNotifications([]);
        setAuthReady(true);
        return;
      }

      const isBootstrapOwner =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      let adminStatus = isBootstrapOwner;
      if (!adminStatus && firebaseUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          adminStatus = adminSnap.exists();
        } catch {
          adminStatus = false;
        }
      }
      setIsAdmin(adminStatus);

      // Ensure user profile exists in Firestore (required before subcollection writes)
      if (firebaseUser.emailVerified) {
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const newProfile = stripUndefined({
              uid: firebaseUser.uid,
              displayName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Customer').slice(0, 120),
              email: (firebaseUser.email || '').slice(0, 200),
              photoURL: firebaseUser.photoURL?.slice(0, 500) || undefined,
              role: adminStatus ? 'admin' : 'customer',
              status: 'active',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(userRef, newProfile);
            setUserProfile({
              uid: firebaseUser.uid,
              displayName: String(newProfile.displayName),
              email: String(newProfile.email),
              photoURL: newProfile.photoURL ? String(newProfile.photoURL) : undefined,
              role: adminStatus ? 'admin' : 'customer',
              status: 'active',
            });
          } else {
            const data = snap.data() as UserProfile;
            setUserProfile(data);
            if (data.role === 'admin') {
              setIsAdmin(true);
            }
          }

          if (isBootstrapOwner) {
            const adminRef = doc(db, 'admins', firebaseUser.uid);
            const adminSnap = await getDoc(adminRef);
            if (!adminSnap.exists()) {
              await setDoc(adminRef, {
                uid: firebaseUser.uid,
                email: firebaseUser.email || BOOTSTRAPPED_ADMIN_EMAIL,
                displayName: (firebaseUser.displayName || 'Food Basket Owner').slice(0, 120),
                createdAt: serverTimestamp(),
              });
            }
          }

          // Merge any guest cart items into Firestore cart
          const rawGuestCart = localStorage.getItem(GUEST_CART_KEY);
          if (rawGuestCart) {
            const guestItems = JSON.parse(rawGuestCart) as CartEntry[];
            if (guestItems.length > 0) {
              const batch = writeBatch(db);
              for (const item of guestItems.slice(0, 30)) {
                if (/^[a-zA-Z0-9_-]+$/.test(item.productId) && item.quantity >= 1) {
                  batch.set(doc(db, 'users', firebaseUser.uid, 'cartItems', item.productId), {
                    userId: firebaseUser.uid,
                    productId: item.productId,
                    quantity: Math.min(99, Math.max(1, Math.round(item.quantity))),
                    updatedAt: serverTimestamp(),
                  });
                }
              }
              await batch.commit();
              localStorage.removeItem(GUEST_CART_KEY);
            }
          }
        } catch (err) {
          console.error('Error initializing user profile:', err);
        }
      }

      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Public Store Settings Listener
  useEffect(() => {
    const settingsRef = doc(db, 'storeSettings', 'main');
    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          setStoreSettings({
            ...DEFAULT_STORE_SETTINGS,
            ...(snap.data() as Partial<StoreSettings>),
          });
        } else {
          setStoreSettings(DEFAULT_STORE_SETTINGS);
        }
      },
      (err) => {
        console.warn('storeSettings listener warning:', err.message);
      },
    );
    return () => unsub();
  }, []);

  // Public / Admin Catalog Listeners (Categories, Products, Coupons, Reviews)
  useEffect(() => {
    if (!authReady) return;

    const categoriesQuery = isAdmin
      ? collection(db, 'categories')
      : query(collection(db, 'categories'), where('isActive', '==', true));

    const productsQuery = isAdmin
      ? collection(db, 'products')
      : query(collection(db, 'products'), where('isActive', '==', true));

    const couponsQuery = isAdmin
      ? collection(db, 'coupons')
      : query(collection(db, 'coupons'), where('isActive', '==', true));

    const reviewsQuery = query(
      collection(db, 'reviews'),
      where('rating', '>=', 1),
      where('rating', '<=', 5),
    );

    const unsubCats = onSnapshot(
      categoriesQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        setFirestoreCategories(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'categories'),
    );

    const unsubProds = onSnapshot(
      productsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
        setFirestoreProducts(list);
        setCatalogLoaded(true);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products'),
    );

    const unsubCoupons = onSnapshot(
      couponsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
        setFirestoreCoupons(list);
      },
      (err) => console.warn('coupons listener warning:', err.message),
    );

    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
        setReviews(list);
      },
      (err) => console.warn('reviews listener warning:', err.message),
    );

    return () => {
      unsubCats();
      unsubProds();
      unsubCoupons();
      unsubReviews();
    };
  }, [authReady, isAdmin]);

  // Authenticated User Data Listeners (Cart, Wishlist, Addresses, Orders, Notifications)
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubCart = onSnapshot(
      collection(db, 'users', user.uid, 'cartItems'),
      (snap) => {
        const items: CartEntry[] = snap.docs.map((d) => {
          const data = d.data() as { productId: string; quantity: number };
          return { productId: data.productId || d.id, quantity: data.quantity };
        });
        setCart(items);
      },
      (err) => console.warn('cart listener warning:', err.message),
    );

    const unsubWishlist = onSnapshot(
      collection(db, 'users', user.uid, 'wishlist'),
      (snap) => {
        setWishlist(snap.docs.map((d) => d.id));
      },
      (err) => console.warn('wishlist listener warning:', err.message),
    );

    const unsubAddresses = onSnapshot(
      collection(db, 'users', user.uid, 'addresses'),
      (snap) => {
        setAddresses(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Address, 'id'>) })));
      },
      (err) => console.warn('addresses listener warning:', err.message),
    );

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), where('userId', '==', user.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => {
            const ta = a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (a.createdAt as { toMillis: () => number }).toMillis()
              : 0;
            const tb = b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (b.createdAt as { toMillis: () => number }).toMillis()
              : 0;
            return tb - ta;
          });
        setOrders(list);
      },
      (err) => console.warn('orders listener warning:', err.message),
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', user.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }));
        setNotifications(list);
      },
      (err) => console.warn('notifications listener warning:', err.message),
    );

    return () => {
      unsubCart();
      unsubWishlist();
      unsubAddresses();
      unsubOrders();
      unsubNotifs();
    };
  }, [authReady, user]);

  // Admin-only listeners for All Orders & All Users
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;

    const unsubAllOrders = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => {
            const ta = a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (a.createdAt as { toMillis: () => number }).toMillis()
              : 0;
            const tb = b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (b.createdAt as { toMillis: () => number }).toMillis()
              : 0;
            return tb - ta;
          });
        setAllOrders(list);
      },
      (err) => console.warn('admin orders listener warning:', err.message),
    );

    const unsubAllUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (err) => console.warn('admin users listener warning:', err.message),
    );

    return () => {
      unsubAllOrders();
      unsubAllUsers();
    };
  }, [authReady, user, isAdmin]);

  // Seed sample data to Firestore (Admin action)
  const seedSampleCatalogToFirestore = useCallback(async () => {
    if (!isAdmin) {
      showToast('Only authorized administrators can seed the store catalog.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      for (const cat of SEED_CATEGORIES) {
        batch.set(
          doc(db, 'categories', cat.id),
          stripUndefined({
            slug: cat.slug,
            name: cat.name,
            description: cat.description,
            imageUrl: cat.imageUrl || undefined,
            sortOrder: cat.sortOrder,
            isActive: cat.isActive,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        );
      }

      for (const prod of SEED_PRODUCTS) {
        batch.set(
          doc(db, 'products', prod.id),
          stripUndefined({
            categoryId: prod.categoryId,
            name: prod.name,
            brand: prod.brand,
            description: prod.description,
            price: prod.price,
            discountedPrice: prod.discountedPrice,
            unit: prod.unit,
            unitValue: prod.unitValue,
            stock: prod.stock,
            images: prod.images,
            tags: prod.tags,
            isFeatured: prod.isFeatured,
            isBestSeller: prod.isBestSeller,
            isActive: prod.isActive,
            isSample: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        );
      }

      for (const coupon of SEED_COUPONS) {
        batch.set(
          doc(db, 'coupons', coupon.id),
          stripUndefined({
            code: coupon.code,
            description: coupon.description,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            minOrderAmount: coupon.minOrderAmount,
            maxDiscount: coupon.maxDiscount,
            isActive: coupon.isActive,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        );
      }

      const settingsSnap = await getDoc(doc(db, 'storeSettings', 'main'));
      if (!settingsSnap.exists()) {
        batch.set(
          doc(db, 'storeSettings', 'main'),
          stripUndefined({
            ...DEFAULT_STORE_SETTINGS,
            updatedAt: serverTimestamp(),
          }),
        );
      }

      await batch.commit();
      showToast('Sample categories, products, and coupons saved to Firestore.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedSampleCatalog');
    }
  }, [isAdmin, showToast]);

  // Auto-seed Firestore once when bootstrapped Admin signs in and Firestore is completely empty
  useEffect(() => {
    if (
      authReady &&
      catalogLoaded &&
      isAdmin &&
      !autoSeededRef.current &&
      firestoreCategories.length === 0 &&
      firestoreProducts.length === 0
    ) {
      autoSeededRef.current = true;
      void seedSampleCatalogToFirestore();
    }
  }, [authReady, catalogLoaded, isAdmin, firestoreCategories.length, firestoreProducts.length, seedSampleCatalogToFirestore]);

  const usingPreviewSeed = catalogLoaded && firestoreProducts.length === 0 && firestoreCategories.length === 0;

  const categories = useMemo<Category[]>(
    () => (firestoreCategories.length > 0 ? firestoreCategories : SEED_CATEGORIES),
    [firestoreCategories],
  );

  const products = useMemo<Product[]>(
    () => (firestoreProducts.length > 0 ? firestoreProducts : SEED_PRODUCTS),
    [firestoreProducts],
  );

  const coupons = useMemo<Coupon[]>(
    () => (firestoreCoupons.length > 0 ? firestoreCoupons : SEED_COUPONS),
    [firestoreCoupons],
  );

  // Auth methods
  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    setAuthModalOpen(false);
    showToast('Signed in with Google.', 'success');
  }, [showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthModalOpen(false);
      showToast('Welcome back to Food Basket.', 'success');
    },
    [showToast],
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 120) });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Verification email best-effort
      }
      setAuthModalOpen(false);
      showToast('Account created. Please check your inbox to verify your email.', 'info');
    },
    [showToast],
  );

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setCart([]);
    setWishlist([]);
    if (page === 'admin') {
      setPageState('home');
    }
    showToast('Signed out.', 'info');
  }, [page, showToast]);

  // Cart & Wishlist mutations
  const persistGuestCart = (next: CartEntry[]) => {
    setCart(next);
    try {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const addToCart = useCallback(
    async (productId: string, quantity = 1) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.', 'error');
        return;
      }

      const existing = cart.find((c) => c.productId === productId);
      const nextQty = Math.min(product.stock, Math.min(99, (existing?.quantity || 0) + quantity));

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'cartItems', productId), {
            userId: user.uid,
            productId,
            quantity: nextQty,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/cartItems/${productId}`);
        }
      } else {
        const updated = existing
          ? cart.map((c) => (c.productId === productId ? { ...c, quantity: nextQty } : c))
          : [...cart, { productId, quantity: nextQty }];
        persistGuestCart(updated);
      }
      showToast(`Added ${product.name.replace(' (Sample)', '')} to cart.`, 'success');
    },
    [cart, products, showToast, user],
  );

  const updateCartQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (quantity <= 0) {
        if (user && user.emailVerified) {
          try {
            await deleteDoc(doc(db, 'users', user.uid, 'cartItems', productId));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/cartItems/${productId}`);
          }
        } else {
          persistGuestCart(cart.filter((c) => c.productId !== productId));
        }
        return;
      }

      const product = products.find((p) => p.id === productId);
      const maxStock = product ? Math.max(1, product.stock) : 99;
      const bounded = Math.min(maxStock, Math.min(99, Math.round(quantity)));

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'cartItems', productId), {
            userId: user.uid,
            productId,
            quantity: bounded,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/cartItems/${productId}`);
        }
      } else {
        persistGuestCart(cart.map((c) => (c.productId === productId ? { ...c, quantity: bounded } : c)));
      }
    },
    [cart, products, user],
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      await updateCartQuantity(productId, 0);
      showToast('Removed item from cart.', 'info');
    },
    [showToast, updateCartQuantity],
  );

  const clearCart = useCallback(async () => {
    if (user && user.emailVerified) {
      const batch = writeBatch(db);
      for (const item of cart) {
        batch.delete(doc(db, 'users', user.uid, 'cartItems', item.productId));
      }
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/cartItems`);
      }
    } else {
      persistGuestCart([]);
    }
  }, [cart, user]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlist.includes(productId);
      if (user && user.emailVerified) {
        const ref = doc(db, 'users', user.uid, 'wishlist', productId);
        try {
          if (exists) {
            await deleteDoc(ref);
            showToast('Removed from wishlist.', 'info');
          } else {
            await setDoc(ref, {
              userId: user.uid,
              productId,
              createdAt: serverTimestamp(),
            });
            showToast('Saved to wishlist.', 'success');
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/wishlist/${productId}`);
        }
      } else {
        const next = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
        setWishlist(next);
        try {
          localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', exists ? 'info' : 'success');
      }
    },
    [showToast, user, wishlist],
  );

  // Computed cart totals
  const { cartCount, cartSubtotal, cartSavings } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    let mrpTotal = 0;
    for (const entry of cart) {
      const prod = products.find((p) => p.id === entry.productId);
      if (!prod) continue;
      count += entry.quantity;
      subtotal += getEffectivePrice(prod) * entry.quantity;
      mrpTotal += prod.price * entry.quantity;
    }
    return {
      cartCount: count,
      cartSubtotal: Math.round(subtotal * 100) / 100,
      cartSavings: Math.max(0, Math.round((mrpTotal - subtotal) * 100) / 100),
    };
  }, [cart, products]);

  // Customer Address Save/Delete
  const saveAddress = useCallback(
    async (
      addr: Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
      existingId?: string,
    ) => {
      if (!user || !user.emailVerified) {
        setAuthModalOpen(true);
        throw new Error('Please sign in with a verified account to save addresses.');
      }
      const id = existingId || `addr-${Date.now()}`;
      const ref = doc(db, 'users', user.uid, 'addresses', id);
      try {
        if (existingId) {
          await updateDoc(
            ref,
            stripUndefined({
              label: addr.label.trim().slice(0, 40),
              fullName: addr.fullName.trim().slice(0, 120),
              phone: addr.phone.trim().slice(0, 24),
              addressLine: addr.addressLine.trim().slice(0, 300),
              landmark: addr.landmark?.trim().slice(0, 160) || '',
              pincode: addr.pincode.trim().slice(0, 10),
              isDefault: addr.isDefault,
              updatedAt: serverTimestamp(),
            }),
          );
        } else {
          await setDoc(
            ref,
            stripUndefined({
              userId: user.uid,
              label: addr.label.trim().slice(0, 40),
              fullName: addr.fullName.trim().slice(0, 120),
              phone: addr.phone.trim().slice(0, 24),
              addressLine: addr.addressLine.trim().slice(0, 300),
              landmark: addr.landmark?.trim().slice(0, 160) || undefined,
              pincode: addr.pincode.trim().slice(0, 10),
              isDefault: addr.isDefault,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
          );
        }
        showToast('Delivery address saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/addresses/${id}`);
      }
    },
    [showToast, user],
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'addresses', addressId));
        showToast('Address removed.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/addresses/${addressId}`);
      }
    },
    [showToast, user],
  );

  // Submit Review
  const submitReview = useCallback(
    async (productId: string, rating: number, comment: string) => {
      if (!user || !user.emailVerified) {
        setAuthModalOpen(true);
        showToast('Please sign in with a verified account to post a review.', 'info');
        return;
      }
      const reviewId = `rev-${user.uid.slice(0, 8)}-${Date.now()}`;
      try {
        await setDoc(doc(db, 'reviews', reviewId), {
          productId,
          userId: user.uid,
          authorName: (user.displayName || user.email?.split('@')[0] || 'Customer').slice(0, 100),
          rating: Math.min(5, Math.max(1, Math.round(rating))),
          comment: comment.trim().slice(0, 800),
          createdAt: serverTimestamp(),
        });
        showToast('Thank you for your review!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
      }
    },
    [showToast, user],
  );

  // Place Order
  const placeOrder = useCallback(
    async (params: {
      customerName: string;
      customerPhone: string;
      fulfillmentType: FulfillmentType;
      deliveryAddress?: string;
      landmark?: string;
      pincode?: string;
      couponCode?: string;
      discountAmount: number;
      deliveryCharge: number;
      paymentMethod: PaymentMethod;
      paymentStatus?: PaymentStatus;
      paymentRef?: string;
      notes?: string;
    }): Promise<Order> => {
      if (!user || !user.emailVerified) {
        setAuthModalOpen(true);
        throw new Error('Please sign in with a verified account to place an order.');
      }
      if (cart.length === 0) {
        throw new Error('Your shopping cart is empty.');
      }

      const items: OrderItem[] = [];
      let subtotal = 0;
      for (const entry of cart) {
        const prod = products.find((p) => p.id === entry.productId);
        if (!prod) continue;
        const unitPrice = getEffectivePrice(prod);
        const lineTotal = Math.round(unitPrice * entry.quantity * 100) / 100;
        subtotal += lineTotal;
        items.push({
          productId: prod.id,
          name: prod.name,
          brand: prod.brand,
          unitLabel: `${prod.unitValue} ${prod.unit}`,
          unitPrice,
          quantity: entry.quantity,
          lineTotal,
          imageUrl: prod.images[0] || '',
        });
      }

      if (items.length === 0) {
        throw new Error('No available catalog items found in cart.');
      }

      subtotal = Math.round(subtotal * 100) / 100;
      const discountAmount = Math.min(subtotal, Math.max(0, Math.round(params.discountAmount * 100) / 100));
      const deliveryCharge = Math.max(0, Math.round(params.deliveryCharge * 100) / 100);
      const totalAmount = Math.max(0, Math.round((subtotal - discountAmount + deliveryCharge) * 100) / 100);

      const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const orderNumber = `FB-${new Date().getFullYear().toString().slice(-2)}${String(Date.now()).slice(-6)}`;
      const finalPaymentStatus: PaymentStatus =
        params.paymentMethod === 'razorpay' && params.paymentStatus === 'verified' && params.paymentRef
          ? 'verified'
          : 'pending';

      const payload = stripUndefined({
        orderNumber,
        userId: user.uid,
        customerName: params.customerName.trim().slice(0, 120),
        customerPhone: params.customerPhone.trim().slice(0, 24),
        customerEmail: user.email?.slice(0, 200) || undefined,
        fulfillmentType: params.fulfillmentType,
        deliveryAddress: params.deliveryAddress?.trim().slice(0, 400) || undefined,
        landmark: params.landmark?.trim().slice(0, 160) || undefined,
        pincode: params.pincode?.trim().slice(0, 10) || undefined,
        items: items.slice(0, 50),
        subtotal,
        discountAmount,
        couponCode: params.couponCode?.trim().toUpperCase().slice(0, 40) || undefined,
        deliveryCharge,
        totalAmount,
        paymentMethod: params.paymentMethod,
        paymentStatus: finalPaymentStatus,
        paymentRef: params.paymentRef?.trim().slice(0, 160) || undefined,
        status: 'placed' as OrderStatus,
        notes: params.notes?.trim().slice(0, 400) || undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await setDoc(doc(db, 'orders', orderId), payload);

        // Create customer order notification
        const notifId = `notif-${Date.now()}`;
        await setDoc(doc(db, 'notifications', notifId), {
          userId: user.uid,
          title: `Order ${orderNumber} placed`,
          message: `Your Food Basket order of ₹${totalAmount} has been received and is awaiting store confirmation.`,
          type: 'order',
          read: false,
          orderId,
          createdAt: serverTimestamp(),
        });

        await clearCart();
        showToast(`Order ${orderNumber} placed successfully!`, 'success');

        return {
          id: orderId,
          ...(payload as Omit<Order, 'id' | 'createdAt' | 'updatedAt'>),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      }
    },
    [cart, clearCart, products, showToast, user],
  );

  const cancelCustomerOrder = useCallback(
    async (orderId: string, reason: string) => {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: 'cancelled',
          cancelReason: reason.trim().slice(0, 300) || 'Cancelled by customer',
          updatedAt: serverTimestamp(),
        });
        showToast('Order cancelled.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [showToast],
  );

  const markNotificationRead = useCallback(async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
    }
  }, []);

  // --- Admin Mutations ---
  const saveStoreSettings = useCallback(
    async (next: Partial<StoreSettings>) => {
      if (!isAdmin) return;
      const merged: StoreSettings = {
        ...storeSettings,
        ...next,
      };
      const payload = stripUndefined({
        storeName: merged.storeName.trim().slice(0, 100),
        tagline: merged.tagline.trim().slice(0, 160),
        phone: merged.phone.trim().slice(0, 32),
        whatsapp: merged.whatsapp.trim().slice(0, 32),
        address: merged.address.trim().slice(0, 300),
        googleRating: Number(merged.googleRating) || 3.4,
        googleReviewCount: Math.max(0, Math.round(Number(merged.googleReviewCount) || 12)),
        policiesConfigured: Boolean(merged.policiesConfigured),
        deliveryEnabled: Boolean(merged.deliveryEnabled),
        pickupEnabled: Boolean(merged.pickupEnabled),
        minOrderAmount: Math.max(0, Number(merged.minOrderAmount) || 0),
        deliveryCharge: Math.max(0, Number(merged.deliveryCharge) || 0),
        freeDeliveryThreshold: Math.max(0, Number(merged.freeDeliveryThreshold) || 0),
        codEnabled: Boolean(merged.codEnabled),
        upiEnabled: Boolean(merged.upiEnabled),
        upiId: merged.upiId?.trim().slice(0, 100) || '',
        razorpayEnabled: Boolean(merged.razorpayEnabled),
        promoBannerText: merged.promoBannerText?.trim().slice(0, 180) || '',
        promoBannerActive: Boolean(merged.promoBannerActive),
        openingHours: merged.openingHours || {},
        updatedAt: serverTimestamp(),
      });
      try {
        await setDoc(doc(db, 'storeSettings', 'main'), payload);
        showToast('Store settings updated live.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'storeSettings/main');
      }
    },
    [isAdmin, showToast, storeSettings],
  );

  const saveCategory = useCallback(
    async (cat: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!isAdmin) return;
      const slug = cat.slug
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || `cat-${Date.now()}`;
      const id = existingId || sanitizeId(`cat-${slug}`);
      const ref = doc(db, 'categories', id);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(
            ref,
            stripUndefined({
              slug,
              name: cat.name.trim().slice(0, 80),
              description: cat.description?.trim().slice(0, 300) || '',
              imageUrl: cat.imageUrl?.trim().slice(0, 500) || '',
              sortOrder: Math.max(0, Math.min(1000, Math.round(cat.sortOrder))),
              isActive: Boolean(cat.isActive),
              updatedAt: serverTimestamp(),
            }),
          );
        } else {
          await setDoc(
            ref,
            stripUndefined({
              slug,
              name: cat.name.trim().slice(0, 80),
              description: cat.description?.trim().slice(0, 300) || undefined,
              imageUrl: cat.imageUrl?.trim().slice(0, 500) || undefined,
              sortOrder: Math.max(0, Math.min(1000, Math.round(cat.sortOrder))),
              isActive: Boolean(cat.isActive),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
          );
        }
        showToast(`Category "${cat.name}" saved.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `categories/${id}`);
      }
    },
    [isAdmin, showToast],
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'categories', categoryId));
        showToast('Category deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
      }
    },
    [isAdmin, showToast],
  );

  const saveProduct = useCallback(
    async (prod: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!isAdmin) return;
      const id = existingId || sanitizeId(`prod-${prod.name}-${Date.now().toString().slice(-4)}`);
      const ref = doc(db, 'products', id);
      const price = Math.max(1, Math.min(100000, Number(prod.price)));
      const discountedPrice =
        typeof prod.discountedPrice === 'number' && prod.discountedPrice > 0 && prod.discountedPrice < price
          ? prod.discountedPrice
          : undefined;
      const cleanImages = (prod.images || [])
        .map((url) => url.trim())
        .filter((url) => url.length > 0 && url.length <= 500 && !url.toLowerCase().startsWith('javascript:'))
        .slice(0, 5);
      const cleanTags = (prod.tags || [])
        .map((t) => t.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 10);

      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(
            ref,
            stripUndefined({
              categoryId: prod.categoryId,
              name: prod.name.trim().slice(0, 140),
              brand: prod.brand.trim().slice(0, 80),
              description: prod.description?.trim().slice(0, 1200) || '',
              price,
              discountedPrice: discountedPrice ?? price,
              unit: prod.unit,
              unitValue: prod.unitValue.trim().slice(0, 30),
              stock: Math.max(0, Math.min(100000, Math.round(Number(prod.stock) || 0))),
              images: cleanImages,
              tags: cleanTags,
              isFeatured: Boolean(prod.isFeatured),
              isBestSeller: Boolean(prod.isBestSeller),
              isActive: Boolean(prod.isActive),
              isSample: Boolean(prod.isSample),
              updatedAt: serverTimestamp(),
            }),
          );
        } else {
          await setDoc(
            ref,
            stripUndefined({
              categoryId: prod.categoryId,
              name: prod.name.trim().slice(0, 140),
              brand: prod.brand.trim().slice(0, 80),
              description: prod.description?.trim().slice(0, 1200) || undefined,
              price,
              discountedPrice,
              unit: prod.unit,
              unitValue: prod.unitValue.trim().slice(0, 30),
              stock: Math.max(0, Math.min(100000, Math.round(Number(prod.stock) || 0))),
              images: cleanImages,
              tags: cleanTags,
              isFeatured: Boolean(prod.isFeatured),
              isBestSeller: Boolean(prod.isBestSeller),
              isActive: Boolean(prod.isActive),
              isSample: Boolean(prod.isSample),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
          );
        }
        showToast(`Product "${prod.name}" saved.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
      }
    },
    [isAdmin, showToast],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'products', productId));
        showToast('Product deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
      }
    },
    [isAdmin, showToast],
  );

  const updateOrderAdmin = useCallback(
    async (
      orderId: string,
      updates: Partial<Pick<Order, 'status' | 'paymentStatus' | 'paymentRef' | 'cancelReason' | 'notes'>>,
    ) => {
      if (!isAdmin) return;
      const targetOrder = allOrders.find((o) => o.id === orderId);
      try {
        await updateDoc(
          doc(db, 'orders', orderId),
          stripUndefined({
            ...updates,
            updatedAt: serverTimestamp(),
          }),
        );

        if (targetOrder && updates.status && updates.status !== targetOrder.status) {
          const statusLabels: Record<OrderStatus, string> = {
            placed: 'Order Placed',
            confirmed: 'Confirmed by Food Basket',
            preparing: 'Being Packed at Kapu Street Store',
            ready_or_out:
              targetOrder.fulfillmentType === 'pickup' ? 'Ready for Pickup' : 'Out for Delivery',
            delivered: 'Delivered',
            cancelled: 'Cancelled',
          };
          const notifId = `notif-${Date.now()}`;
          await setDoc(doc(db, 'notifications', notifId), {
            userId: targetOrder.userId,
            title: `Order ${targetOrder.orderNumber}: ${statusLabels[updates.status]}`,
            message: `Your order status was updated to ${statusLabels[updates.status]}.`,
            type: 'order',
            read: false,
            orderId,
            createdAt: serverTimestamp(),
          });
        }
        showToast('Order updated.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [allOrders, isAdmin, showToast],
  );

  const saveCoupon = useCallback(
    async (coupon: Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!isAdmin) return;
      const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]+/g, '').slice(0, 32);
      const id = existingId || code;
      const ref = doc(db, 'coupons', id);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(
            ref,
            stripUndefined({
              code,
              description: coupon.description?.trim().slice(0, 200) || '',
              discountType: coupon.discountType,
              discountValue: Math.max(1, Number(coupon.discountValue)),
              minOrderAmount: Math.max(0, Number(coupon.minOrderAmount) || 0),
              maxDiscount:
                typeof coupon.maxDiscount === 'number' && coupon.maxDiscount > 0
                  ? coupon.maxDiscount
                  : 50000,
              isActive: Boolean(coupon.isActive),
              updatedAt: serverTimestamp(),
            }),
          );
        } else {
          await setDoc(
            ref,
            stripUndefined({
              code,
              description: coupon.description?.trim().slice(0, 200) || undefined,
              discountType: coupon.discountType,
              discountValue: Math.max(1, Number(coupon.discountValue)),
              minOrderAmount: Math.max(0, Number(coupon.minOrderAmount) || 0),
              maxDiscount:
                typeof coupon.maxDiscount === 'number' && coupon.maxDiscount > 0
                  ? coupon.maxDiscount
                  : undefined,
              isActive: Boolean(coupon.isActive),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
          );
        }
        showToast(`Coupon ${code} saved.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `coupons/${id}`);
      }
    },
    [isAdmin, showToast],
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'coupons', couponId));
        showToast('Coupon deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
      }
    },
    [isAdmin, showToast],
  );

  const updateUserStatusAdmin = useCallback(
    async (uid: string, status: 'active' | 'suspended') => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'users', uid), {
          status,
          updatedAt: serverTimestamp(),
        });
        showToast(`Customer account marked ${status}.`, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isAdmin, showToast],
  );

  const value: StoreContextValue = {
    page,
    setPage,
    selectedProductId,
    openProduct,
    selectedCategoryId,
    openCategory,
    globalSearch,
    setGlobalSearch,
    cartDrawerOpen,
    setCartDrawerOpen,
    authModalOpen,
    setAuthModalOpen,
    user,
    userProfile,
    authReady,
    isAdmin,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOutUser,
    storeSettings,
    categories,
    products,
    reviews,
    coupons,
    cart,
    wishlist,
    addresses,
    orders,
    allOrders,
    allUsers,
    notifications,
    paymentConfig,
    catalogLoaded,
    usingPreviewSeed,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    cartCount,
    cartSubtotal,
    cartSavings,
    saveAddress,
    deleteAddress,
    submitReview,
    placeOrder,
    cancelCustomerOrder,
    markNotificationRead,
    seedSampleCatalogToFirestore,
    saveStoreSettings,
    saveCategory,
    deleteCategory,
    saveProduct,
    deleteProduct,
    updateOrderAdmin,
    saveCoupon,
    deleteCoupon,
    updateUserStatusAdmin,
    toasts,
    showToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
