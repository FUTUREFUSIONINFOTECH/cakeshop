import { useEffect, useState } from 'react';
import { Monitor, Smartphone, LayoutGrid, RotateCcw, Check, LogIn, Truck, Palette, Sun, Moon } from 'lucide-react';
import {
  ActiveFrameView,
  CatalogProduct,
  CustomerProfile,
  OrderLifecycleStatus,
  OrderRecord,
  PaymentMethod,
  PaymentTransaction,
  ProductAvailability,
  RawMaterialItem,
  ShopOwnerProfile,
} from './types/cakeshop';
import {
  INITIAL_CUSTOMER_PROFILE,
  INITIAL_ORDERS,
  INITIAL_PAYMENTS,
  INITIAL_PRODUCTS,
  INITIAL_RAW_MATERIALS,
  INITIAL_SHOP_PROFILE,
} from './data/mockData';
import { APP_THEMES } from './themes/appThemes';
import { MobilePhoneFrame, DesktopMonitorFrame } from './components/DeviceFrames';
import { CustomerMobileApp } from './components/CustomerMobileApp';
import { CustomerWebsite } from './components/CustomerWebsite';
import { ShopMobileApp } from './components/ShopMobileApp';
import { ShopWebsite } from './components/ShopWebsite';
import { DeliveryMobileApp } from './components/DeliveryMobileApp';

const STORAGE_KEY = 'cakeshop360_separate_frames_v8';

interface PersistedState {
  activeFrame: ActiveFrameView;
  themeId: string;
  payments: PaymentTransaction[];
  orders: OrderRecord[];
  products: CatalogProduct[];
  rawMaterials: RawMaterialItem[];
  customerProfile: CustomerProfile;
  shopProfile: ShopOwnerProfile;
  customerLoggedIn?: boolean;
  shopLoggedIn?: boolean;
  deliveryLoggedIn?: boolean;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.payments && parsed.orders && parsed.customerProfile && parsed.shopProfile) {
        return {
          activeFrame: parsed.activeFrame ?? 'all',
          themeId: parsed.themeId ?? APP_THEMES[0].id,
          payments: parsed.payments,
          orders: parsed.orders,
          products: parsed.products && parsed.products.length > 0 ? parsed.products : INITIAL_PRODUCTS,
          rawMaterials:
            parsed.rawMaterials && parsed.rawMaterials.length > 0
              ? parsed.rawMaterials
              : INITIAL_RAW_MATERIALS,
          customerProfile: parsed.customerProfile,
          shopProfile: parsed.shopProfile,
          customerLoggedIn: parsed.customerLoggedIn ?? true,
          shopLoggedIn: parsed.shopLoggedIn ?? true,
          deliveryLoggedIn: parsed.deliveryLoggedIn ?? true,
        };
      }
    }
  } catch {
    // Fallback to initial seed
  }
  return {
    activeFrame: 'all',
    themeId: APP_THEMES[0].id,
    payments: INITIAL_PAYMENTS,
    orders: INITIAL_ORDERS,
    products: INITIAL_PRODUCTS,
    rawMaterials: INITIAL_RAW_MATERIALS,
    customerProfile: INITIAL_CUSTOMER_PROFILE,
    shopProfile: INITIAL_SHOP_PROFILE,
    customerLoggedIn: true,
    shopLoggedIn: true,
    deliveryLoggedIn: true,
  };
}

const FRAME_TABS: {
  id: ActiveFrameView;
  label: string;
  icon: typeof LayoutGrid;
}[] = [
  { id: 'all', label: 'All 5 Frames', icon: LayoutGrid },
  { id: 'customer-app', label: 'Customer App (Mobile)', icon: Smartphone },
  { id: 'customer-website', label: 'Customer Website (Monitor)', icon: Monitor },
  { id: 'shopkeeper-website', label: 'Shopkeeper Website (Monitor)', icon: Monitor },
  { id: 'shopkeeper-app', label: 'Shopkeeper App (Mobile)', icon: Smartphone },
  { id: 'delivery-app', label: 'Delivery App (Mobile)', icon: Truck },
];

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [activeFrame, setActiveFrame] = useState<ActiveFrameView>(initial.activeFrame);
  const [themeId, setThemeId] = useState<string>(initial.themeId);
  const [payments, setPayments] = useState<PaymentTransaction[]>(initial.payments);
  const [orders, setOrders] = useState<OrderRecord[]>(initial.orders);
  const [products, setProducts] = useState<CatalogProduct[]>(initial.products);
  const [rawMaterials, setRawMaterials] = useState<RawMaterialItem[]>(initial.rawMaterials);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(initial.customerProfile);
  const [shopProfile, setShopProfile] = useState<ShopOwnerProfile>(initial.shopProfile);
  const [customerLoggedIn, setCustomerLoggedIn] = useState<boolean>(initial.customerLoggedIn ?? true);
  const [shopLoggedIn, setShopLoggedIn] = useState<boolean>(initial.shopLoggedIn ?? true);
  const [deliveryLoggedIn, setDeliveryLoggedIn] = useState<boolean>(initial.deliveryLoggedIn ?? true);
  const [themeModeFilter, setThemeModeFilter] = useState<'all' | 'light' | 'dark'>('all');

  const activeTheme = APP_THEMES.find((t) => t.id === themeId) ?? APP_THEMES[0];
  const visibleThemes =
    themeModeFilter === 'all'
      ? APP_THEMES
      : APP_THEMES.filter((t) => (themeModeFilter === 'dark' ? t.isDark : !t.isDark));

  useEffect(() => {
    try {
      const payload: PersistedState = {
        activeFrame,
        themeId,
        payments,
        orders,
        products,
        rawMaterials,
        customerProfile,
        shopProfile,
        customerLoggedIn,
        shopLoggedIn,
        deliveryLoggedIn,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    activeFrame,
    themeId,
    payments,
    orders,
    products,
    rawMaterials,
    customerProfile,
    shopProfile,
    customerLoggedIn,
    shopLoggedIn,
    deliveryLoggedIn,
  ]);

  const deductInventory = (items: { productId: string; qty: number }[]) => {
    if (items.length === 0) return;
    setProducts((prev) =>
      prev.map((prod) => {
        const line = items.find((i) => i.productId === prod.id);
        if (!line) return prod;
        const nextStock = Math.max(0, prod.stockQty - line.qty);
        const nextAvail: ProductAvailability =
          nextStock === 0
            ? 'Out of Stock'
            : nextStock <= 4
              ? 'Low Stock'
              : prod.availability === 'Pre-Booking Only'
                ? 'Pre-Booking Only'
                : 'Available';
        return {
          ...prod,
          stockQty: nextStock,
          availability: nextAvail,
        };
      })
    );
  };

  const handleSettleBalance = (paymentId: string, amount: number, method: PaymentMethod) => {
    setPayments((prev) =>
      prev.map((p) => {
        if (p.id !== paymentId) return p;
        const paidAmount = p.paidAmount + amount;
        const remainingBalance = Math.max(0, p.remainingBalance - amount);
        return {
          ...p,
          paidAmount,
          remainingBalance,
          paymentMethod: method,
          status: remainingBalance === 0 ? 'Fully Paid' : 'Partially Paid',
        };
      })
    );

    setOrders((prev) =>
      prev.map((o) => {
        if (o.paymentId !== paymentId) return o;
        const paidAmount = o.paidAmount + amount;
        const remainingBalance = Math.max(0, o.remainingBalance - amount);
        return {
          ...o,
          paidAmount,
          remainingBalance,
          paymentStatus: remainingBalance === 0 ? 'Fully Paid' : 'Partially Paid',
        };
      })
    );
  };

  const handleAddPayment = (newPayment: PaymentTransaction) => {
    setPayments((prev) => [newPayment, ...prev]);
    const newOrder: OrderRecord = {
      orderNumber: newPayment.orderNumber,
      customerName: newPayment.customerName,
      customerPhone: newPayment.customerPhone,
      orderType: newPayment.orderType,
      fulfillmentType: newPayment.fulfillmentType,
      status: 'Completed',
      orderDate: newPayment.dateTime.split(',')[0],
      scheduledDateTime: newPayment.dateTime,
      itemSummary: newPayment.items.map((i) => `${i.name} (${i.qty})`).join(', '),
      totalAmount: newPayment.totalAmount,
      paidAmount: newPayment.paidAmount,
      remainingBalance: newPayment.remainingBalance,
      paymentStatus: newPayment.status,
      paymentId: newPayment.id,
    };
    setOrders((prev) => [newOrder, ...prev]);
  };

  const handleCompletePosSale = (
    newPayment: PaymentTransaction,
    soldItems: { productId: string; qty: number }[]
  ) => {
    handleAddPayment(newPayment);
    deductInventory(soldItems);
  };

  const handlePlaceCustomerOrder = (
    payment: PaymentTransaction,
    order: OrderRecord,
    purchasedItems: { productId: string; qty: number }[]
  ) => {
    setPayments((prev) => [payment, ...prev]);
    setOrders((prev) => [order, ...prev]);
    deductInventory(purchasedItems);
  };

  const handleAddProduct = (product: CatalogProduct) => {
    setProducts((prev) => [product, ...prev]);
  };

  const handleUpdateProductAvailability = (
    productId: string,
    availability: ProductAvailability
  ) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, availability } : p))
    );
  };

  const handleAdjustProductStock = (productId: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const nextStock = Math.max(0, p.stockQty + delta);
        const nextAvail: ProductAvailability =
          nextStock === 0
            ? 'Out of Stock'
            : nextStock <= 4
              ? 'Low Stock'
              : p.availability === 'Pre-Booking Only'
                ? 'Pre-Booking Only'
                : 'Available';
        return { ...p, stockQty: nextStock, availability: nextAvail };
      })
    );
  };

  const handleRestockRawMaterial = (materialId: string, addQty: number) => {
    const todayLabel = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setRawMaterials((prev) =>
      prev.map((m) =>
        m.id === materialId
          ? { ...m, currentStock: m.currentStock + addQty, lastRestocked: todayLabel }
          : m
      )
    );
  };

  const handleAddRawMaterial = (material: RawMaterialItem) => {
    setRawMaterials((prev) => [material, ...prev]);
  };

  const handleAdjustRawMaterialStock = (materialId: string, delta: number) => {
    const todayLabel = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setRawMaterials((prev) =>
      prev.map((m) =>
        m.id === materialId
          ? {
              ...m,
              currentStock: Math.max(0, m.currentStock + delta),
              lastRestocked: delta > 0 ? todayLabel : m.lastRestocked,
            }
          : m
      )
    );
  };

  const handleAdvanceOrderStatus = (
    orderNumber: string,
    nextStatus: OrderLifecycleStatus
  ) => {
    const timeStamp = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setOrders((prev) =>
      prev.map((o) => {
        if (o.orderNumber !== orderNumber) return o;
        const patch: Partial<OrderRecord> = { status: nextStatus };

        if (nextStatus === 'Confirmed') {
          patch.shopConfirmedAt = o.shopConfirmedAt || timeStamp;
          if (o.fulfillmentType === 'Store Pickup' && !o.pickupCode) {
            patch.pickupCode = `PICK-${o.orderNumber.slice(-4)}`;
          }
        }
        if (nextStatus === 'Preparing') {
          patch.shopConfirmedAt = o.shopConfirmedAt || timeStamp;
          patch.preparingAt = timeStamp;
        }
        if (nextStatus === 'Ready for Pickup') {
          patch.dispatchedAt = timeStamp;
          if (!o.pickupCode) patch.pickupCode = `PICK-${o.orderNumber.slice(-4)}`;
        }
        if (nextStatus === 'Out for Delivery') {
          patch.dispatchedAt = timeStamp;
          patch.deliveryPartnerName = o.deliveryPartnerName || 'Senthil Kumar M.';
          patch.deliveryPartnerPhone = o.deliveryPartnerPhone || '+91 99401 66712';
          patch.deliveryVehicle = o.deliveryVehicle || 'TN 07 CK 4821';
          patch.deliveryEtaMins = o.deliveryEtaMins ?? 16;
          patch.handoverOtp = o.handoverOtp || String(Math.floor(1000 + Math.random() * 8999));
          patch.deliveryAddress =
            o.deliveryAddress || 'Flat 4B, Lotus Enclave, Lattice Bridge Road, Adyar, Chennai - 600020';
        }
        if (nextStatus === 'Delivered' || nextStatus === 'Completed') {
          patch.deliveredAt = timeStamp;
          patch.deliveryEtaMins = 0;
        }

        return { ...o, ...patch };
      })
    );
  };

  const handleRejectOrder = (orderNumber: string, reason: string) => {
    const target = orders.find((o) => o.orderNumber === orderNumber);
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? {
              ...o,
              status: 'Cancelled',
              rejectionReason: reason,
              paymentStatus: o.paidAmount > 0 ? 'Refunded' : o.paymentStatus,
            }
          : o
      )
    );
    if (target) {
      setPayments((prev) =>
        prev.map((p) =>
          p.id === target.paymentId && p.paidAmount > 0
            ? {
                ...p,
                status: 'Refunded',
                remainingBalance: 0,
                notes: `Auto-refunded: ${reason}`,
              }
            : p
        )
      );
    }
  };

  const handleVerifyHandoverOtpDelivery = (
    orderNumber: string,
    enteredOtp: string,
    collectCodBalance: boolean
  ): { ok: boolean; error?: string } => {
    const target = orders.find((o) => o.orderNumber === orderNumber);
    if (!target) return { ok: false, error: 'Order not found.' };

    const expectedOtp = target.handoverOtp || target.orderNumber.slice(-4);
    if (enteredOtp.trim() !== expectedOtp) {
      return {
        ok: false,
        error: `Wrong Handover OTP! Ask customer for the 4-digit OTP on their Customer App (${target.orderNumber}).`,
      };
    }

    const timeStamp = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const settleBalance = collectCodBalance && target.remainingBalance > 0;
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? {
              ...o,
              status: 'Delivered',
              deliveredAt: timeStamp,
              deliveryEtaMins: 0,
              paidAmount: settleBalance ? o.totalAmount : o.paidAmount,
              remainingBalance: settleBalance ? 0 : o.remainingBalance,
              paymentStatus: settleBalance ? 'Fully Paid' : o.paymentStatus,
            }
          : o
      )
    );

    if (settleBalance) {
      setPayments((prev) =>
        prev.map((p) =>
          p.id === target.paymentId
            ? {
                ...p,
                paidAmount: p.totalAmount,
                remainingBalance: 0,
                paymentMethod: 'Cash on Delivery',
                status: 'Fully Paid',
                notes: 'COD settled at doorstep with Customer Handover OTP verification.',
              }
            : p
        )
      );
    }

    return { ok: true };
  };

  const handleUpdateDeliveryEta = (orderNumber: string, etaMins: number) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber ? { ...o, deliveryEtaMins: etaMins } : o
      )
    );
  };

  const handleResetDemoData = () => {
    setPayments(INITIAL_PAYMENTS);
    setOrders(INITIAL_ORDERS);
    setProducts(INITIAL_PRODUCTS);
    setRawMaterials(INITIAL_RAW_MATERIALS);
    setCustomerProfile(INITIAL_CUSTOMER_PROFILE);
    setShopProfile(INITIAL_SHOP_PROFILE);
    setCustomerLoggedIn(true);
    setShopLoggedIn(true);
    setDeliveryLoggedIn(true);
    localStorage.removeItem(STORAGE_KEY);
  };

  const showCustomerApp = activeFrame === 'all' || activeFrame === 'customer-app';
  const showCustomerWebsite = activeFrame === 'all' || activeFrame === 'customer-website';
  const showShopkeeperWebsite = activeFrame === 'all' || activeFrame === 'shopkeeper-website';
  const showShopkeeperApp = activeFrame === 'all' || activeFrame === 'shopkeeper-app';
  const showDeliveryApp = activeFrame === 'all' || activeFrame === 'delivery-app';

  return (
    <div className="min-h-screen flex flex-col bg-[#ECEFF5] text-[#0F172A]">
      {/* Studio Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2.5">
          <span
            style={{ backgroundColor: activeTheme.swatch }}
            className="w-2.5 h-6 rounded-full inline-block shrink-0 transition-colors duration-200"
          />
          <span>Cake Shop 360</span>
        </span>

        {/* 5-Tab Frame Selector */}
        <nav
          aria-label="Separate platform frames"
          className="flex items-center gap-1 p-1 bg-slate-100/90 border border-slate-200 rounded-xl overflow-x-auto"
        >
          {FRAME_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeFrame === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFrame(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const nextState = !(customerLoggedIn && shopLoggedIn && deliveryLoggedIn);
              setCustomerLoggedIn(nextState);
              setShopLoggedIn(nextState);
              setDeliveryLoggedIn(nextState);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">
              {customerLoggedIn && shopLoggedIn && deliveryLoggedIn
                ? 'Demo Login Screens'
                : 'Sign In All'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleResetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset Demo Data</span>
          </button>
        </div>
      </header>

      {/* Upgraded App Theme Color Studio Bar */}
      <div className="bg-white border-b border-slate-200/90 px-4 sm:px-8 py-3">
        <div className="max-w-[1540px] mx-auto space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <Palette className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="font-semibold text-slate-900">
                {activeFrame === 'all'
                  ? '5 Separate Platform Frames'
                  : FRAME_TABS.find((t) => t.id === activeFrame)?.label}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-600">
                Active Theme: <strong className="text-slate-900">{activeTheme.name}</strong> ({activeTheme.family})
              </span>
            </div>

            {/* Light / Dark Theme Mode Filter */}
            <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setThemeModeFilter('all')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  themeModeFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Themes ({APP_THEMES.length})
              </button>
              <button
                type="button"
                onClick={() => setThemeModeFilter('light')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  themeModeFilter === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="w-3 h-3" />
                <span>Light ({APP_THEMES.filter((t) => !t.isDark).length})</span>
              </button>
              <button
                type="button"
                onClick={() => setThemeModeFilter('dark')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  themeModeFilter === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="w-3 h-3" />
                <span>Dark ({APP_THEMES.filter((t) => t.isDark).length})</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {visibleThemes.map((theme) => {
              const isSelected = theme.id === activeTheme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setThemeId(theme.id)}
                  title={`${theme.name} · ${theme.family} (${theme.isDark ? 'Dark' : 'Light'})`}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-xl border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  {/* Split two-tone color swatch: Primary accent + Canvas surface */}
                  <span
                    style={{
                      background: `linear-gradient(135deg, ${theme.swatch} 55%, ${theme.secondarySwatch} 55%)`,
                    }}
                    className="w-4 h-4 rounded-full border border-black/20 flex items-center justify-center shrink-0 shadow-inner"
                  >
                    {isSelected && (
                      <Check
                        className="w-2.5 h-2.5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]"
                        strokeWidth={3}
                      />
                    )}
                  </span>
                  <span>{theme.name}</span>
                  {theme.isDark && (
                    <Moon className={`w-3 h-3 shrink-0 ${isSelected ? 'text-amber-300' : 'text-slate-400'}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Stage: 5 Separate Device Frames */}
      <main className="flex-1 w-full max-w-[1540px] mx-auto px-4 sm:px-8 py-8 space-y-12">
        {/* Section 1: Customer Frames (Customer App + Customer Website) */}
        {(showCustomerApp || showCustomerWebsite) && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-300/80 pb-3.5">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                {activeFrame === 'all'
                  ? '01. Customer Mobile App & Customer Website'
                  : activeFrame === 'customer-app'
                    ? 'Customer Mobile App'
                    : 'Customer E-Commerce Website'}
              </h2>
              <span className="text-xs text-slate-500">
                All Products & Photos · Next Page Catalog & Checkout Flow · My Orders · Payment History · Profile
              </span>
            </div>

            <div
              className={`flex flex-col ${
                showCustomerApp && showCustomerWebsite
                  ? '2xl:flex-row 2xl:items-start gap-8 items-center'
                  : 'items-center'
              }`}
            >
              {showCustomerApp && (
                <div className="shrink-0 flex justify-center">
                  <MobilePhoneFrame title="1. Customer App (Mobile Frame)" theme={activeTheme}>
                    <CustomerMobileApp
                      customerProfile={customerProfile}
                      shopProfile={shopProfile}
                      products={products}
                      payments={payments}
                      orders={orders}
                      isLoggedIn={customerLoggedIn}
                      onLoginChange={setCustomerLoggedIn}
                      onPlaceCustomerOrder={handlePlaceCustomerOrder}
                      onSettleBalance={handleSettleBalance}
                      onUpdateCustomerProfile={setCustomerProfile}
                    />
                  </MobilePhoneFrame>
                </div>
              )}

              {showCustomerWebsite && (
                <div className="flex-1 min-w-0 w-full flex justify-center">
                  <DesktopMonitorFrame
                    title="2. Customer Website (Monitor Screen)"
                    url="https://velvetcrumb.cakeshop360.in"
                    theme={activeTheme}
                  >
                    <CustomerWebsite
                      customerProfile={customerProfile}
                      shopProfile={shopProfile}
                      products={products}
                      payments={payments}
                      orders={orders}
                      isLoggedIn={customerLoggedIn}
                      onLoginChange={setCustomerLoggedIn}
                      onPlaceCustomerOrder={handlePlaceCustomerOrder}
                      onSettleBalance={handleSettleBalance}
                      onAddPayment={handleAddPayment}
                      onUpdateCustomerProfile={setCustomerProfile}
                      onUpdateShopProfile={setShopProfile}
                    />
                  </DesktopMonitorFrame>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 2: Shopkeeper Frames (Shopkeeper Website + Shopkeeper App) */}
        {(showShopkeeperWebsite || showShopkeeperApp) && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-300/70 pb-3">
              <h2 className="text-lg font-semibold text-slate-900">
                {activeFrame === 'all'
                  ? '02. Shopkeeper Management Website & Shopkeeper Mobile App'
                  : activeFrame === 'shopkeeper-website'
                    ? 'Shopkeeper Management Website'
                    : 'Shopkeeper Mobile App'}
              </h2>
              <span className="text-xs text-slate-500">
                Reports · POS Billing Counter · Add Products · Synchronized Inventory · Orders & Payment History
              </span>
            </div>

            <div
              className={`flex flex-col ${
                showShopkeeperWebsite && showShopkeeperApp
                  ? '2xl:flex-row 2xl:items-start gap-8 items-center'
                  : 'items-center'
              }`}
            >
              {showShopkeeperWebsite && (
                <div className="flex-1 min-w-0 w-full flex justify-center">
                  <DesktopMonitorFrame
                    title="3. Shopkeeper Website (Monitor Screen)"
                    url="https://partner.cakeshop360.in/dashboard"
                    theme={activeTheme}
                  >
                    <ShopWebsite
                      customerProfile={customerProfile}
                      shopProfile={shopProfile}
                      payments={payments}
                      orders={orders}
                      products={products}
                      rawMaterials={rawMaterials}
                      isLoggedIn={shopLoggedIn}
                      onLoginChange={setShopLoggedIn}
                      onSettleBalance={handleSettleBalance}
                      onAddPayment={handleAddPayment}
                      onCompletePosSale={handleCompletePosSale}
                      onAddProduct={handleAddProduct}
                      onUpdateProductAvailability={handleUpdateProductAvailability}
                      onAdjustProductStock={handleAdjustProductStock}
                      onRestockRawMaterial={handleRestockRawMaterial}
                      onAddRawMaterial={handleAddRawMaterial}
                      onAdjustRawMaterialStock={handleAdjustRawMaterialStock}
                      onAdvanceOrderStatus={handleAdvanceOrderStatus}
                      onRejectOrder={handleRejectOrder}
                      onUpdateCustomerProfile={setCustomerProfile}
                      onUpdateShopProfile={setShopProfile}
                    />
                  </DesktopMonitorFrame>
                </div>
              )}

              {showShopkeeperApp && (
                <div className="shrink-0 flex justify-center">
                  <MobilePhoneFrame title="4. Shopkeeper App (Mobile Frame)" theme={activeTheme}>
                    <ShopMobileApp
                      shopProfile={shopProfile}
                      payments={payments}
                      orders={orders}
                      products={products}
                      rawMaterials={rawMaterials}
                      isLoggedIn={shopLoggedIn}
                      onLoginChange={setShopLoggedIn}
                      onSettleBalance={handleSettleBalance}
                      onCompletePosSale={handleCompletePosSale}
                      onAddProduct={handleAddProduct}
                      onAdjustProductStock={handleAdjustProductStock}
                      onRestockRawMaterial={handleRestockRawMaterial}
                      onAddRawMaterial={handleAddRawMaterial}
                      onAdjustRawMaterialStock={handleAdjustRawMaterialStock}
                      onAdvanceOrderStatus={handleAdvanceOrderStatus}
                      onRejectOrder={handleRejectOrder}
                      onUpdateShopProfile={setShopProfile}
                    />
                  </MobilePhoneFrame>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 3: Dedicated Delivery Partner Mobile App (Customer Handover OTP Verification) */}
        {showDeliveryApp && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-300/70 pb-3">
              <h2 className="text-lg font-semibold text-slate-900">
                {activeFrame === 'all'
                  ? '03. Delivery Partner Mobile App (Customer Handover OTP Verification)'
                  : 'Delivery Partner Mobile App'}
              </h2>
              <span className="text-xs text-slate-500">
                Live Doorstep Drops · Bakery Pickup Queue · Mandatory Customer 4-Digit Handover OTP · COD Settlement
              </span>
            </div>

            <div className="flex justify-center">
              <MobilePhoneFrame title="5. Delivery App (Mobile Frame)" theme={activeTheme}>
                <DeliveryMobileApp
                  shopProfile={shopProfile}
                  orders={orders}
                  isLoggedIn={deliveryLoggedIn}
                  onLoginChange={setDeliveryLoggedIn}
                  onAdvanceOrderStatus={handleAdvanceOrderStatus}
                  onVerifyHandoverOtpDelivery={handleVerifyHandoverOtpDelivery}
                  onUpdateDeliveryEta={handleUpdateDeliveryEta}
                />
              </MobilePhoneFrame>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
