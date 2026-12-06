import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Database,
  Edit3,
  FolderTree,
  Package,
  Plus,
  Printer,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatINR,
  formatTimestamp,
  getEffectivePrice,
  type Category,
  type Coupon,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type Product,
  type ProductUnit,
  type StoreSettings,
} from '../types/store';

type AdminTab =
  | 'analytics'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'settings';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    isAdmin,
    storeSettings,
    categories,
    products,
    coupons,
    allOrders,
    allUsers,
    paymentConfig,
    usingPreviewSeed,
    setPage,
    setAuthModalOpen,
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
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [revenueRange, setRevenueRange] = useState<'daily' | 'monthly'>('daily');

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [prodSearch, setProdSearch] = useState('');
  const [pName, setPName] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCatId, setPCatId] = useState(categories[0]?.id || 'cat-fruits-vegetables');
  const [pPrice, setPPrice] = useState('100');
  const [pDiscounted, setPDiscounted] = useState('');
  const [pUnit, setPUnit] = useState<ProductUnit>('kg');
  const [pUnitValue, setPUnitValue] = useState('1');
  const [pStock, setPStock] = useState('20');
  const [pDesc, setPDesc] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pFeatured, setPFeatured] = useState(false);
  const [pBestSeller, setPBestSeller] = useState(false);
  const [pActive, setPActive] = useState(true);
  const [pSample, setPSample] = useState(false);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cSlug, setCSlug] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cImage, setCImage] = useState('');
  const [cOrder, setCOrder] = useState('1');

  // Order Management State
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Customer Management State
  const [selectedCustomerUid, setSelectedCustomerUid] = useState<string | null>(null);

  // Coupon Form State
  const [cpCode, setCpCode] = useState('');
  const [cpDesc, setCpDesc] = useState('');
  const [cpType, setCpType] = useState<'flat' | 'percent'>('flat');
  const [cpVal, setCpVal] = useState('50');
  const [cpMin, setCpMin] = useState('500');
  const [cpMax, setCpMax] = useState('100');

  // Store Settings Draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  // Analytics Calculations
  const analytics = useMemo(() => {
    const validOrders = allOrders.filter((o) => o.status !== 'cancelled');
    const totalSales = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const pendingOrders = allOrders.filter((o) =>
      ['placed', 'confirmed', 'preparing', 'ready_or_out'].includes(o.status),
    ).length;
    const completedOrders = allOrders.filter((o) => o.status === 'delivered').length;
    const lowStock = products.filter((p) => p.stock <= 5);

    // Best-selling products from real orders
    const soldMap: Record<string, { name: string; qty: number; revenue: number }> = {};
    for (const ord of validOrders) {
      for (const item of ord.items) {
        if (!soldMap[item.productId]) {
          soldMap[item.productId] = { name: item.name, qty: 0, revenue: 0 };
        }
        soldMap[item.productId].qty += item.quantity;
        soldMap[item.productId].revenue += item.lineTotal;
      }
    }
    const bestSellers = Object.entries(soldMap)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    // Daily / Monthly chart buckets
    const buckets: Record<string, number> = {};
    for (const ord of validOrders) {
      const rawDate = ord.createdAt;
      let dt: Date;
      if (rawDate && typeof (rawDate as { toDate?: () => Date }).toDate === 'function') {
        dt = (rawDate as { toDate: () => Date }).toDate();
      } else if (rawDate instanceof Date) {
        dt = rawDate;
      } else {
        dt = new Date();
      }
      const key =
        revenueRange === 'daily'
          ? dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
          : dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      buckets[key] = (buckets[key] || 0) + ord.totalAmount;
    }
    const chartData = Object.entries(buckets).map(([label, revenue]) => ({
      label,
      revenue: Math.round(revenue),
    }));

    return {
      totalSales,
      totalOrders: allOrders.length,
      pendingOrders,
      completedOrders,
      totalCustomers: allUsers.length,
      lowStock,
      bestSellers,
      chartData,
    };
  }, [allOrders, allUsers.length, products, revenueRange]);

  if (!user || !isAdmin) {
    return (
      <div className="bg-[#F4F8FC] py-16 px-4">
        <div className="max-w-lg mx-auto bg-white border border-[#DCE7F3] rounded-2xl p-10 text-center space-y-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="w-14 h-14 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0C1E35]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-[#425466]">
            This console is restricted to authorized Food Basket store administrators.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            {!user && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors"
              >
                Sign in as Admin
              </button>
            )}
            <button
              type="button"
              onClick={() => setPage('home')}
              className="px-5 py-2.5 text-sm font-semibold text-[#0C1E35] border border-[#D1D5DB] hover:bg-[#F4F8FC] rounded-xl transition-colors"
            >
              Back to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  const openNewProductForm = () => {
    setEditingProduct(null);
    setPName('');
    setPBrand('');
    setPCatId(categories[0]?.id || 'cat-fruits-vegetables');
    setPPrice('');
    setPDiscounted('');
    setPUnit('kg');
    setPUnitValue('1');
    setPStock('25');
    setPDesc('');
    setPImageUrl('');
    setPFeatured(false);
    setPBestSeller(false);
    setPActive(true);
    setPSample(false);
    setProductModalOpen(true);
  };

  const openEditProductForm = (prod: Product) => {
    setEditingProduct(prod);
    setPName(prod.name);
    setPBrand(prod.brand);
    setPCatId(prod.categoryId);
    setPPrice(String(prod.price));
    setPDiscounted(prod.discountedPrice && prod.discountedPrice < prod.price ? String(prod.discountedPrice) : '');
    setPUnit(prod.unit);
    setPUnitValue(prod.unitValue);
    setPStock(String(prod.stock));
    setPDesc(prod.description || '');
    setPImageUrl(prod.images[0] || '');
    setPFeatured(prod.isFeatured);
    setPBestSeller(prod.isBestSeller);
    setPActive(prod.isActive);
    setPSample(prod.isSample);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(pPrice);
    const discNum = pDiscounted ? Number(pDiscounted) : undefined;
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      showToast('Enter a valid price above ₹0.', 'error');
      return;
    }
    if (discNum !== undefined && discNum > priceNum) {
      showToast('Discounted price cannot exceed MRP.', 'error');
      return;
    }

    await saveProduct(
      {
        categoryId: pCatId,
        name: pName,
        brand: pBrand,
        description: pDesc,
        price: priceNum,
        discountedPrice: discNum,
        unit: pUnit,
        unitValue: pUnitValue,
        stock: Math.max(0, Math.round(Number(pStock) || 0)),
        images: pImageUrl.trim() ? [pImageUrl.trim()] : [],
        tags: [],
        isFeatured: pFeatured,
        isBestSeller: pBestSeller,
        isActive: pActive,
        isSample: pSample,
      },
      editingProduct?.id,
    );
    setProductModalOpen(false);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug =
      cSlug.trim() ||
      cName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    await saveCategory(
      {
        name: cName,
        slug,
        description: cDesc,
        imageUrl: cImage,
        sortOrder: Number(cOrder) || categories.length + 1,
        isActive: true,
      },
      editingCatId || undefined,
    );
    setEditingCatId(null);
    setCName('');
    setCSlug('');
    setCDesc('');
    setCImage('');
    setCOrder(String(categories.length + 1));
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCoupon({
      code: cpCode,
      description: cpDesc,
      discountType: cpType,
      discountValue: Number(cpVal) || 10,
      minOrderAmount: Number(cpMin) || 0,
      maxDiscount: Number(cpMax) || 500,
      isActive: true,
    });
    setCpCode('');
    setCpDesc('');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveStoreSettings({
      ...settingsDraft,
      policiesConfigured: true,
    });
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
      p.brand.toLowerCase().includes(prodSearch.toLowerCase()),
  );

  const filteredOrders =
    orderStatusFilter === 'all'
      ? allOrders
      : allOrders.filter((o) => o.status === orderStatusFilter);

  const navItems: Array<{ key: AdminTab; label: string; icon: React.ReactNode }> = [
    { key: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { key: 'categories', label: 'Categories', icon: <FolderTree className="w-4 h-4" /> },
    { key: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { key: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { key: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { key: 'settings', label: 'Store Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="bg-[#F4F8FC] min-h-[calc(100vh-4rem)]">
      {/* Crisp Modern SaaS Console Header */}
      <section className="bg-gradient-to-r from-[#EBF5FF] via-[#F4FAFF] to-white border-b border-[#DCE7F3] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0284C7]">
              Food Basket Admin · {navItems.find((n) => n.key === activeTab)?.label}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0C1E35]">
              Store Management Console
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {usingPreviewSeed && (
              <button
                type="button"
                onClick={() => void seedSampleCatalogToFirestore()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0C1E35] bg-[#F4F8FC] border border-[#D1D5DB] hover:border-[#0284C7] hover:bg-[#F0F9FF] hover:text-[#0284C7] rounded-xl whitespace-nowrap transition-colors"
              >
                <Database className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>Seed Sample Data to Firestore</span>
              </button>
            )}
            <button
              type="button"
              onClick={openNewProductForm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl whitespace-nowrap transition-colors shadow-[0_1px_2px_rgba(2,132,199,0.2)]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Workspace Grid: Crisp White Sidebar + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-3 lg:sticky lg:top-24 no-print space-y-5">
            <div className="rounded-2xl bg-white border border-[#DCE7F3] p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <p className="hidden lg:block px-3 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                Operations
              </p>
              <nav aria-label="Admin sections" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
                {navItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 text-sm rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === item.key
                        ? 'bg-[#F0F9FF] text-[#0284C7] font-semibold border border-[#BAE6FD]'
                        : 'text-[#425466] font-medium hover:bg-[#F4F8FC] hover:text-[#0C1E35] border border-transparent'
                    }`}
                  >
                    <span className={activeTab === item.key ? 'text-[#0284C7]' : 'text-[#64748B]'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            {!storeSettings.policiesConfigured && (
              <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] space-y-2 text-xs">
                <p className="font-semibold text-[#0C1E35]">Action needed: Store Policies</p>
                <p className="text-[#425466] leading-relaxed">
                  Configure opening hours, delivery/pickup availability, and fees so customers can
                  complete online checkout.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="font-semibold text-[#EA580C] hover:underline"
                >
                  Open Store Settings →
                </button>
              </div>
            )}
          </aside>

          <div className="lg:col-span-9 space-y-8 min-w-0">
            {/* 1. ANALYTICS */}
            {activeTab === 'analytics' && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {[
                    { label: 'Total Sales', value: formatINR(analytics.totalSales) },
                    { label: 'Total Orders', value: String(analytics.totalOrders) },
                    { label: 'Pending Orders', value: String(analytics.pendingOrders) },
                    { label: 'Completed Orders', value: String(analytics.completedOrders) },
                    { label: 'Registered Customers', value: String(analytics.totalCustomers) },
                    { label: 'Low-Stock Items (≤5)', value: String(analytics.lowStock.length) },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="p-5 rounded-2xl border border-[#DCE7F3] bg-white space-y-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        {kpi.label}
                      </p>
                      <p className="font-mono text-2xl font-bold tabular-nums text-[#0C1E35]">
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Revenue Chart */}
                <div className="p-6 rounded-2xl border border-[#DCE7F3] bg-white space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#0C1E35]">
                        Revenue Overview
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Calculated from non-cancelled Firestore orders
                      </p>
                    </div>
                    <div className="inline-flex p-1 bg-[#F4F8FC] rounded-xl border border-[#DCE7F3]">
                      <button
                        type="button"
                        onClick={() => setRevenueRange('daily')}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                          revenueRange === 'daily'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-[#425466] hover:text-[#0C1E35]'
                        }`}
                      >
                        Daily
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevenueRange('monthly')}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                          revenueRange === 'monthly'
                            ? 'bg-[#0284C7] text-white'
                            : 'text-[#425466] hover:text-[#0C1E35]'
                        }`}
                      >
                        Monthly
                      </button>
                    </div>
                  </div>

                  {analytics.chartData.length === 0 ? (
                    <div className="h-56 flex items-center justify-center bg-[#F4F8FC] border border-[#DCE7F3] rounded-xl text-sm text-[#425466]">
                      Revenue bars will populate automatically once customer orders are placed.
                    </div>
                  ) : (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#DCE7F3" />
                          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                          <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                          <Tooltip formatter={(val) => [formatINR(Number(val ?? 0)), 'Revenue']} />
                          <Bar dataKey="revenue" fill="#0284C7" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

              {/* Low Stock & Best Sellers */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl border border-[#DCE7F3] bg-white space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#EA580C]" />
                    <h3 className="font-display text-base font-semibold text-[#0C1E35]">
                      Low-Stock Alerts
                    </h3>
                  </div>
                  {analytics.lowStock.length === 0 ? (
                    <p className="text-xs text-[#425466]">All catalog products have healthy stock levels.</p>
                  ) : (
                    <div className="divide-y divide-[#F4F8FC]">
                      {analytics.lowStock.map((p) => (
                        <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-medium text-[#0C1E35] truncate">{p.name}</p>
                            <p className="text-red-700 font-mono tabular-nums">
                              Stock: {p.stock}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditProductForm(p)}
                            className="px-2.5 py-1 font-semibold text-[#0284C7] bg-[#F0F9FF] border border-[#BAE6FD] rounded-md shrink-0"
                          >
                            Restock
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-5 rounded-xl border border-[#DCE7F3] bg-white space-y-3">
                  <h3 className="font-display text-base font-semibold text-[#0C1E35]">
                    Best-Selling Products
                  </h3>
                  {analytics.bestSellers.length === 0 ? (
                    <p className="text-xs text-[#425466]">
                      Best-selling items will appear here as orders come in.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#F4F8FC]">
                      {analytics.bestSellers.map((b) => (
                        <div key={b.id} className="py-2.5 flex items-center justify-between text-xs">
                          <span className="font-medium text-[#0C1E35] truncate pr-3">{b.name}</span>
                          <span className="font-mono tabular-nums text-[#425466] shrink-0">
                            {b.qty} sold · {formatINR(b.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Filter products by name or brand..."
                  className="w-full sm:w-80 px-3.5 py-2 text-sm border border-[#D1D5DB] rounded-xl"
                />
                <span className="text-xs text-[#425466] tabular-nums">
                  {filteredProducts.length} products
                </span>
              </div>

              <div className="border border-[#DCE7F3] rounded-xl overflow-x-auto bg-white">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#DCE7F3] bg-[#F4F8FC] text-left text-xs text-[#425466]">
                      <th className="py-3 px-4 font-medium">Product</th>
                      <th className="py-3 px-4 font-medium">Pack</th>
                      <th className="py-3 px-4 font-medium text-right">Price</th>
                      <th className="py-3 px-4 font-medium text-right">Stock</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F8FC]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F4F8FC]">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#0C1E35]">{p.name}</p>
                          <p className="text-xs text-[#425466]">
                            {p.brand} {p.isSample ? '· Sample' : ''} {!p.isActive ? '· Hidden' : ''}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#425466]">
                          {p.unitValue} {p.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <span className="font-semibold text-[#0C1E35]">
                            {formatINR(getEffectivePrice(p))}
                          </span>
                          {p.discountedPrice && p.discountedPrice < p.price && (
                            <span className="block text-[11px] text-[#425466] line-through">
                              {formatINR(p.price)}
                            </span>
                          )}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                            p.stock <= 0 ? 'text-red-700' : p.stock <= 5 ? 'text-[#EA580C]' : 'text-[#0284C7]'
                          }`}
                        >
                          {p.stock}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditProductForm(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0C1E35] border border-[#DCE7F3] hover:bg-[#F4F8FC] rounded-md mr-2"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteProduct(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="inline-flex items-center p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={(e) => void handleSaveCategory(e)}
                className="lg:col-span-5 p-5 rounded-xl border border-[#DCE7F3] bg-white space-y-3"
              >
                <h2 className="font-display text-lg font-semibold text-[#0C1E35]">
                  {editingCatId ? 'Edit Category' : 'Add Category'}
                </h2>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Category Name"
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
                <input
                  type="text"
                  value={cSlug}
                  onChange={(e) => setCSlug(e.target.value)}
                  placeholder="slug-name (optional)"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                />
                <textarea
                  rows={2}
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  placeholder="Short description"
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
                <input
                  type="text"
                  value={cImage}
                  onChange={(e) => setCImage(e.target.value)}
                  placeholder="Image URL (optional)"
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
                <input
                  type="number"
                  min={0}
                  value={cOrder}
                  onChange={(e) => setCOrder(e.target.value)}
                  placeholder="Sort Order"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0284C7] rounded-lg"
                  >
                    {editingCatId ? 'Update Category' : 'Save Category'}
                  </button>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setCName('');
                        setCSlug('');
                        setCDesc('');
                        setCImage('');
                      }}
                      className="px-3 py-2 text-xs border border-[#DCE7F3] rounded-lg"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 border border-[#DCE7F3] rounded-xl bg-white divide-y divide-[#F4F8FC]">
                {categories.map((cat: Category) => (
                  <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0C1E35]">{cat.name}</p>
                      <p className="text-xs text-[#425466]">
                        /{cat.slug} · Order #{cat.sortOrder}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCName(cat.name);
                          setCSlug(cat.slug);
                          setCDesc(cat.description || '');
                          setCImage(cat.imageUrl || '');
                          setCOrder(String(cat.sortOrder));
                        }}
                        className="px-2.5 py-1 text-xs font-medium border border-[#DCE7F3] rounded-md"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCategory(cat.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'placed', 'confirmed', 'preparing', 'ready_or_out', 'delivered', 'cancelled'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize ${
                        orderStatusFilter === st
                          ? 'bg-[#0284C7] text-white'
                          : 'bg-[#F4F8FC] text-[#425466] hover:text-[#0C1E35]'
                      }`}
                    >
                      {st === 'ready_or_out' ? 'Ready / Out' : st}
                    </button>
                  ),
                )}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="p-10 rounded-xl border border-[#DCE7F3] bg-[#F4F8FC] text-center text-sm text-[#425466]">
                  No orders in this status yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-5 rounded-xl border border-[#DCE7F3] bg-white space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="font-mono text-sm font-bold text-[#0C1E35]">
                            {ord.orderNumber} · {formatINR(ord.totalAmount)}
                          </p>
                          <p className="text-xs text-[#425466]">
                            {ord.customerName} ({ord.customerPhone}) ·{' '}
                            {formatTimestamp(ord.createdAt)} ·{' '}
                            <span className="capitalize">{ord.fulfillmentType}</span>
                          </p>
                          {ord.deliveryAddress && (
                            <p className="text-xs text-[#425466] mt-0.5">
                              {ord.deliveryAddress}
                              {ord.landmark ? `, ${ord.landmark}` : ''} — {ord.pincode}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Status for ${ord.orderNumber}`}
                            value={ord.status}
                            onChange={(e) =>
                              void updateOrderAdmin(ord.id, {
                                status: e.target.value as OrderStatus,
                              })
                            }
                            className="px-2.5 py-1.5 text-xs font-medium border border-[#D1D5DB] rounded-lg bg-white"
                          >
                            <option value="placed">Order Placed</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="preparing">Preparing</option>
                            <option value="ready_or_out">Ready / Out for Delivery</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>

                          <select
                            aria-label={`Payment status for ${ord.orderNumber}`}
                            value={ord.paymentStatus}
                            onChange={(e) =>
                              void updateOrderAdmin(ord.id, {
                                paymentStatus: e.target.value as PaymentStatus,
                              })
                            }
                            className="px-2.5 py-1.5 text-xs font-medium border border-[#D1D5DB] rounded-lg bg-white"
                          >
                            <option value="pending">Payment: Pending</option>
                            <option value="verified">Payment: Verified</option>
                            <option value="failed">Payment: Failed</option>
                            <option value="refunded">Payment: Refunded</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(ord)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0C1E35] border border-[#D1D5DB] hover:bg-[#F4F8FC] rounded-lg"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Invoice</span>
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#F4F8FC] text-xs text-[#425466] flex flex-wrap justify-between gap-2">
                        <span>
                          {ord.items.map((i) => `${i.name.replace(/\s*\(Sample\)$/i, '')} ×${i.quantity}`).join(', ')}
                        </span>
                        <span className="uppercase font-mono">
                          {ord.paymentMethod} {ord.paymentRef ? `(${ord.paymentRef})` : ''}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. CUSTOMERS */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="border border-[#DCE7F3] rounded-xl overflow-x-auto bg-white">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#DCE7F3] bg-[#F4F8FC] text-left text-xs text-[#425466]">
                      <th className="py-3 px-4 font-medium">Customer</th>
                      <th className="py-3 px-4 font-medium">Role &amp; Status</th>
                      <th className="py-3 px-4 font-medium text-right">Orders</th>
                      <th className="py-3 px-4 font-medium text-right">Total Spend</th>
                      <th className="py-3 px-4 font-medium text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F8FC]">
                    {allUsers.map((u) => {
                      const custOrders = allOrders.filter((o) => o.userId === u.uid);
                      const spend = custOrders
                        .filter((o) => o.status !== 'cancelled')
                        .reduce((s, o) => s + o.totalAmount, 0);
                      return (
                        <tr key={u.uid}>
                          <td className="py-3 px-4">
                            <p className="font-medium text-[#0C1E35]">{u.displayName}</p>
                            <p className="text-xs text-[#425466]">{u.email}</p>
                          </td>
                          <td className="py-3 px-4 text-xs capitalize">
                            {u.role} ·{' '}
                            <span className={u.status === 'suspended' ? 'text-red-700' : 'text-[#0284C7]'}>
                              {u.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {custOrders.length}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {formatINR(spend)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCustomerUid(selectedCustomerUid === u.uid ? null : u.uid)
                              }
                              className="text-xs font-semibold text-[#0284C7] hover:underline"
                            >
                              History
                            </button>
                            {u.role !== 'admin' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateUserStatusAdmin(
                                    u.uid,
                                    u.status === 'active' ? 'suspended' : 'active',
                                  )
                                }
                                className="text-xs text-[#425466] hover:text-[#0C1E35] underline"
                              >
                                {u.status === 'active' ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {selectedCustomerUid && (
                <div className="p-5 rounded-xl border border-[#DCE7F3] bg-[#F4F8FC] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-[#0C1E35]">
                      Customer Order History
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomerUid(null)}
                      className="text-xs text-[#425466] hover:text-[#0C1E35]"
                    >
                      Close
                    </button>
                  </div>
                  {allOrders.filter((o) => o.userId === selectedCustomerUid).length === 0 ? (
                    <p className="text-xs text-[#425466]">This customer has not placed any orders yet.</p>
                  ) : (
                    allOrders
                      .filter((o) => o.userId === selectedCustomerUid)
                      .map((o) => (
                        <div
                          key={o.id}
                          className="p-3 rounded-lg bg-white border border-[#DCE7F3] flex justify-between text-xs"
                        >
                          <span className="font-mono font-semibold">{o.orderNumber}</span>
                          <span className="capitalize">{o.status}</span>
                          <span className="font-mono">{formatINR(o.totalAmount)}</span>
                        </div>
                      ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* 6. COUPONS */}
          {activeTab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={(e) => void handleSaveCoupon(e)}
                className="lg:col-span-5 p-5 rounded-xl border border-[#DCE7F3] bg-white space-y-3"
              >
                <h2 className="font-display text-lg font-semibold text-[#0C1E35]">Create Coupon</h2>
                <input
                  type="text"
                  required
                  value={cpCode}
                  onChange={(e) => setCpCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. PUTTUR10)"
                  className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#D1D5DB] rounded-lg"
                />
                <input
                  type="text"
                  value={cpDesc}
                  onChange={(e) => setCpDesc(e.target.value)}
                  placeholder="Description"
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={cpType}
                    onChange={(e) => setCpType(e.target.value as 'flat' | 'percent')}
                    className="px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg bg-white"
                  >
                    <option value="flat">Flat ₹ Off</option>
                    <option value="percent">Percentage % Off</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    value={cpVal}
                    onChange={(e) => setCpVal(e.target.value)}
                    placeholder="Discount Value"
                    className="px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={cpMin}
                    onChange={(e) => setCpMin(e.target.value)}
                    placeholder="Min Order ₹"
                    className="px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                  />
                  <input
                    type="number"
                    min={0}
                    value={cpMax}
                    onChange={(e) => setCpMax(e.target.value)}
                    placeholder="Max Discount ₹"
                    className="px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0284C7] rounded-lg"
                >
                  Save Coupon
                </button>
              </form>

              <div className="lg:col-span-7 border border-[#DCE7F3] rounded-xl bg-white divide-y divide-[#F4F8FC]">
                {coupons.map((c: Coupon) => (
                  <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-[#0C1E35]">{c.code}</p>
                      <p className="text-xs text-[#425466]">
                        {c.discountType === 'flat' ? `₹${c.discountValue} off` : `${c.discountValue}% off`}{' '}
                        · Min order {formatINR(c.minOrderAmount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteCoupon(c.id)}
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. STORE SETTINGS */}
          {activeTab === 'settings' && (
            <form
              onSubmit={(e) => void handleSaveSettings(e)}
              className="p-6 rounded-xl border border-[#DCE7F3] bg-white space-y-6"
            >
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0C1E35]">
                  Food Basket Store Settings
                </h2>
                <p className="text-xs text-[#425466]">
                  Changes update the live storefront, checkout fulfillment options, and opening hours immediately.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Store Name</label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.storeName}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, storeName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Brand Tagline</label>
                  <input
                    type="text"
                    value={settingsDraft.tagline}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={settingsDraft.phone}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={settingsDraft.whatsapp}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Store Address</label>
                <input
                  type="text"
                  value={settingsDraft.address}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
              </div>

              {/* Fulfillment & Fees */}
              <div className="pt-4 border-t border-[#DCE7F3] space-y-4">
                <h3 className="font-display text-base font-semibold text-[#0C1E35]">
                  Fulfillment &amp; Delivery Policies
                </h3>
                <div className="flex flex-wrap gap-6 text-sm">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.deliveryEnabled}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, deliveryEnabled: e.target.checked })
                      }
                      className="rounded text-[#0284C7]"
                    />
                    <span>Enable Local Delivery</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.pickupEnabled}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, pickupEnabled: e.target.checked })
                      }
                      className="rounded text-[#0284C7]"
                    />
                    <span>Enable Store Pickup</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Min Order Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.minOrderAmount}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          minOrderAmount: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Delivery Charge (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.deliveryCharge}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          deliveryCharge: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Free Delivery Above (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          freeDeliveryThreshold: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Settings */}
              <div className="pt-4 border-t border-[#DCE7F3] space-y-4">
                <h3 className="font-display text-base font-semibold text-[#0C1E35]">
                  Payment Methods
                </h3>
                <div className="flex flex-wrap gap-6 text-sm">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.codEnabled}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, codEnabled: e.target.checked })
                      }
                    />
                    <span>Cash on Delivery</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.upiEnabled}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, upiEnabled: e.target.checked })
                      }
                    />
                    <span>UPI</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.razorpayEnabled}
                      disabled={!paymentConfig.razorpayConfigured}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, razorpayEnabled: e.target.checked })
                      }
                    />
                    <span>
                      Razorpay{' '}
                      {paymentConfig.razorpayConfigured
                        ? `(${paymentConfig.mode} keys ready)`
                        : '(add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Settings > Secrets first)'}
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Store UPI ID (Optional)</label>
                  <input
                    type="text"
                    value={settingsDraft.upiId || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, upiId: e.target.value })}
                    placeholder="foodbasketputtur@upi"
                    className="w-full sm:w-80 px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                  />
                </div>
              </div>

              {/* Promotional Banner */}
              <div className="pt-4 border-t border-[#DCE7F3] space-y-3">
                <label className="inline-flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={settingsDraft.promoBannerActive}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, promoBannerActive: e.target.checked })
                    }
                  />
                  <span>Show Promotional Top Banner</span>
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={settingsDraft.promoBannerText || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, promoBannerText: e.target.value })
                  }
                  placeholder="E.g. Fresh vegetables restocked every morning at Kapu Street!"
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
              </div>

              {/* Opening Hours */}
              <div className="pt-4 border-t border-[#DCE7F3] space-y-3">
                <h3 className="font-display text-base font-semibold text-[#0C1E35]">
                  Store Opening Hours
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DAYS.map((day) => (
                    <div key={day} className="flex items-center gap-3">
                      <label className="w-24 text-xs font-medium capitalize text-[#425466]">
                        {day}
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.openingHours?.[day] || ''}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            openingHours: {
                              ...(settingsDraft.openingHours || {}),
                              [day]: e.target.value,
                            },
                          })
                        }
                        placeholder="e.g. 8:00 AM – 9:30 PM or Closed"
                        className="flex-1 px-3 py-1.5 text-xs border border-[#D1D5DB] rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl"
              >
                Save Store Settings
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setProductModalOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
          <form
            onSubmit={(e) => void handleSaveProduct(e)}
            className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#DCE7F3] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0C1E35]">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 text-[#425466] hover:text-[#0C1E35]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Brand *</label>
                <input
                  type="text"
                  required
                  value={pBrand}
                  onChange={(e) => setPBrand(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category *</label>
                <select
                  value={pCatId}
                  onChange={(e) => setPCatId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Stock Count *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">MRP Price (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  step="0.5"
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Discounted Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={pDiscounted}
                  onChange={(e) => setPDiscounted(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#D1D5DB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Pack Value *</label>
                <input
                  type="text"
                  required
                  value={pUnitValue}
                  onChange={(e) => setPUnitValue(e.target.value)}
                  placeholder="e.g. 500, 1, 5"
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Unit *</label>
                <select
                  value={pUnit}
                  onChange={(e) => setPUnit(e.target.value as ProductUnit)}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg bg-white"
                >
                  <option value="kg">kg</option>
                  <option value="g">g</option>
                  <option value="litre">litre</option>
                  <option value="ml">ml</option>
                  <option value="packet">packet</option>
                  <option value="piece">piece</option>
                  <option value="dozen">dozen</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Product Image URL</label>
              <input
                type="text"
                value={pImageUrl}
                onChange={(e) => setPImageUrl(e.target.value)}
                placeholder="https://... or /src/assets/images/..."
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Description</label>
              <textarea
                rows={3}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-lg"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pBestSeller} onChange={(e) => setPBestSeller(e.target.checked)} />
                <span>Best Seller</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pActive} onChange={(e) => setPActive(e.target.checked)} />
                <span>Active on Storefront</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pSample} onChange={(e) => setPSample(e.target.checked)} />
                <span>Mark as Sample Item</span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 text-xs font-medium border border-[#DCE7F3] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg"
              >
                {editingProduct ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-[#DCE7F3] p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#DCE7F3] pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0C1E35]">
                  {storeSettings.storeName} — Invoice
                </h2>
                <p className="text-xs text-[#425466] mt-1">{storeSettings.address}</p>
                <p className="text-xs font-mono text-[#425466]">{storeSettings.phone}</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-mono font-bold text-sm text-[#0C1E35]">{invoiceOrder.orderNumber}</p>
                <p className="text-[#425466]">{formatTimestamp(invoiceOrder.createdAt)}</p>
              </div>
            </div>

            <div className="text-xs grid grid-cols-2 gap-4">
              <div>
                <p className="font-semibold text-[#0C1E35]">Billed To</p>
                <p>{invoiceOrder.customerName}</p>
                <p className="font-mono">{invoiceOrder.customerPhone}</p>
                {invoiceOrder.deliveryAddress && <p>{invoiceOrder.deliveryAddress}</p>}
              </div>
              <div className="text-right">
                <p className="font-semibold text-[#0C1E35]">Order Summary</p>
                <p className="capitalize">Fulfillment: {invoiceOrder.fulfillmentType}</p>
                <p className="uppercase">
                  Payment: {invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus})
                </p>
              </div>
            </div>

            <table className="w-full text-xs">
              <thead>
                <tr className="border-y border-[#DCE7F3] text-left">
                  <th className="py-2">Item</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F8FC]">
                {invoiceOrder.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2">
                      {item.name} ({item.unitLabel})
                    </td>
                    <td className="py-2 text-right font-mono">{item.quantity}</td>
                    <td className="py-2 text-right font-mono">{formatINR(item.unitPrice)}</td>
                    <td className="py-2 text-right font-mono">{formatINR(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="text-xs space-y-1 max-w-xs ml-auto border-t border-[#DCE7F3] pt-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">{formatINR(invoiceOrder.subtotal)}</span>
              </div>
              {invoiceOrder.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span className="font-mono">-{formatINR(invoiceOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono">{formatINR(invoiceOrder.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-[#DCE7F3]">
                <span>Grand Total</span>
                <span className="font-mono">{formatINR(invoiceOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="px-4 py-2 text-xs font-medium border border-[#DCE7F3] rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0284C7] rounded-lg"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
