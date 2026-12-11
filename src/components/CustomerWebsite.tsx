import { useMemo, useState } from 'react';
import {
  ShoppingBag,
  Search,
  Star,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import {
  CatalogProduct,
  CustomerProfile,
  FulfillmentType,
  OrderRecord,
  OrderType,
  PaymentMethod,
  PaymentTransaction,
  ShopOwnerProfile,
} from '../types/cakeshop';
import { formatINR } from '../utils/formatters';
import { SmartImage } from './SmartImage';
import { PaymentHistoryView } from './PaymentHistoryView';
import { ProfileView } from './ProfileView';
import { OrdersView } from './OrdersView';
import { PaginationBar } from './PaginationBar';
import { PaymentGatewayModal } from './PaymentGatewayModal';
import { DemoLoginScreen } from './DemoLoginScreen';

interface CustomerWebsiteProps {
  customerProfile: CustomerProfile;
  shopProfile: ShopOwnerProfile;
  products: CatalogProduct[];
  payments: PaymentTransaction[];
  orders: OrderRecord[];
  isLoggedIn?: boolean;
  onLoginChange?: (loggedIn: boolean) => void;
  onPlaceCustomerOrder: (
    payment: PaymentTransaction,
    order: OrderRecord,
    purchasedItems: { productId: string; qty: number }[]
  ) => void;
  onSettleBalance: (paymentId: string, amount: number, method: PaymentMethod) => void;
  onAddPayment: (newPayment: PaymentTransaction) => void;
  onUpdateCustomerProfile: (updated: CustomerProfile) => void;
  onUpdateShopProfile: (updated: ShopOwnerProfile) => void;
}

type StoreTab = 'storefront' | 'orders' | 'payments' | 'profile';
type StorePageStep = 'list' | 'details' | 'checkout' | 'confirmed';

export function CustomerWebsite({
  customerProfile,
  shopProfile,
  products,
  payments,
  orders,
  isLoggedIn = true,
  onLoginChange,
  onPlaceCustomerOrder,
  onSettleBalance,
  onAddPayment,
  onUpdateCustomerProfile,
  onUpdateShopProfile,
}: CustomerWebsiteProps) {
  const [activeTab, setActiveTab] = useState<StoreTab>('storefront');
  const [storeStep, setStoreStep] = useState<StorePageStep>('list');
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogPage, setCatalogPage] = useState(1);

  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [weightIdx, setWeightIdx] = useState(1);
  const [eggless, setEggless] = useState(true);
  const [qty, setQty] = useState(1);
  const [cakeMsg, setCakeMsg] = useState('');
  const [orderType, setOrderType] = useState<'Immediate' | 'Advance Pre-Booking'>('Immediate');
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('Home Delivery');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [pinCheck, setPinCheck] = useState(customerProfile.addresses[0]?.pinCode ?? '600020');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    total: number;
    paid: number;
    gatewayRef: string;
    method: PaymentMethod;
  } | null>(null);
  const [showGatewayModal, setShowGatewayModal] = useState(false);

  const [focusedPaymentId, setFocusedPaymentId] = useState<string | null>(null);

  const filteredCatalog = useMemo(() => {
    return products.filter((p) => {
      const matchCat = category === 'All' || p.category === category;
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q || p.name.toLowerCase().includes(q) || p.flavour.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, category, searchQuery]);

  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / pageSize));
  const safePage = Math.min(catalogPage, totalPages);
  const pagedCatalog = filteredCatalog.slice((safePage - 1) * pageSize, safePage * pageSize);

  const myOrdersCount = useMemo(
    () => orders.filter((o) => o.customerName.includes('Keerthana')).length,
    [orders]
  );

  const myPaidTotal = useMemo(
    () =>
      payments
        .filter((p) => p.customerId === 'CUST-2048')
        .reduce((s, p) => s + p.paidAmount, 0),
    [payments]
  );

  const openProductDetailsPage = (prod: CatalogProduct) => {
    setSelectedProduct(prod);
    setWeightIdx(Math.min(1, prod.weights.length - 1));
    setEggless(true);
    setQty(1);
    setCakeMsg('');
    setOrderType(prod.prepHours >= 12 ? 'Advance Pre-Booking' : 'Immediate');
    setStoreStep('details');
  };

  const activeVariant = selectedProduct
    ? selectedProduct.weights[weightIdx] ?? selectedProduct.weights[0]
    : null;
  const subtotal = (activeVariant?.price ?? 0) * qty;
  const deliveryCharge =
    fulfillment === 'Home Delivery' && subtotal < shopProfile.freeDeliveryThreshold
      ? shopProfile.baseDeliveryCharge
      : 0;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryCharge + tax;
  const paidNow =
    orderType === 'Advance Pre-Booking'
      ? Math.round((total * shopProfile.advanceBookingPercent) / 100)
      : payMethod === 'Cash on Delivery'
        ? 0
        : total;

  const pinEligible = shopProfile.serviceablePins.includes(pinCheck.trim());

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !activeVariant) return;
    setShowGatewayModal(true);
  };

  const finalizeWebOrder = (finalMethod: PaymentMethod, gatewayRef: string) => {
    if (!selectedProduct || !activeVariant) return;
    const isAdvance = orderType === 'Advance Pre-Booking';
    const actualPaid =
      isAdvance
        ? Math.round((total * shopProfile.advanceBookingPercent) / 100)
        : finalMethod === 'Cash on Delivery'
          ? 0
          : total;
    const remaining = Math.max(0, total - actualPaid);

    const now = new Date();
    const orderNum = `ORD-360-${Math.floor(8900 + Math.random() * 999)}`;
    const payId = `PAY-${Math.floor(92000 + Math.random() * 7999)}`;
    const invNum = `INV-2026-${Math.floor(4500 + Math.random() * 499)}`;

    const defaultAddr = customerProfile.addresses[0];
    const formattedAddr = defaultAddr
      ? `${defaultAddr.line1}, ${defaultAddr.area}, ${defaultAddr.city} - ${defaultAddr.pinCode}`
      : 'Flat 4B, Lotus Enclave, Adyar, Chennai - 600020';

    const payment: PaymentTransaction = {
      id: payId,
      invoiceNumber: invNum,
      orderNumber: orderNum,
      customerId: customerProfile.id,
      customerName: customerProfile.fullName,
      customerPhone: customerProfile.mobile,
      shopName: shopProfile.shopName,
      orderType: orderType as OrderType,
      fulfillmentType: fulfillment,
      paymentMethod: finalMethod,
      gatewayRef,
      dateTime:
        now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ', ' +
        now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      dateISO: now.toISOString().slice(0, 10),
      subtotal,
      discount: 0,
      deliveryCharge,
      taxAmount: tax,
      totalAmount: total,
      paidAmount: actualPaid,
      remainingBalance: remaining,
      status: remaining === 0 ? 'Fully Paid' : isAdvance ? 'Advance Paid' : 'Pending',
      notes: cakeMsg ? `Cake Message: "${cakeMsg}"` : 'Placed via Customer Website.',
      items: [
        {
          name: selectedProduct.name,
          variant: `${activeVariant.label} · ${eggless ? 'Eggless' : 'Regular'}`,
          qty,
          unitPrice: activeVariant.price,
          total: subtotal,
        },
      ],
    };

    const order: OrderRecord = {
      orderNumber: orderNum,
      customerName: customerProfile.fullName,
      customerPhone: customerProfile.mobile,
      orderType: orderType as OrderType,
      fulfillmentType: fulfillment,
      status: 'Order Placed',
      orderDate: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      scheduledDateTime: isAdvance ? '15 Dec 2026 · 05:00 PM' : 'Today · Within 90 mins',
      itemSummary: `${selectedProduct.name} (${activeVariant.label} × ${qty})`,
      customizationSummary: `${eggless ? 'Eggless' : 'Regular'}${cakeMsg ? ` · "${cakeMsg}"` : ''}`,
      totalAmount: total,
      paidAmount: actualPaid,
      remainingBalance: remaining,
      paymentStatus: payment.status,
      paymentId: payId,
      deliveryAddress: fulfillment === 'Home Delivery' ? formattedAddr : undefined,
      pickupCode: fulfillment === 'Store Pickup' ? `PICK-${orderNum.slice(-4)}` : undefined,
      handoverOtp:
        fulfillment === 'Home Delivery'
          ? String(Math.floor(1000 + Math.random() * 8999))
          : undefined,
    };

    onPlaceCustomerOrder(payment, order, [{ productId: selectedProduct.id, qty }]);
    setShowGatewayModal(false);
    setConfirmedOrder({
      orderNumber: orderNum,
      total,
      paid: actualPaid,
      gatewayRef,
      method: finalMethod,
    });
    setStoreStep('confirmed');
  };

  if (!isLoggedIn) {
    return (
      <DemoLoginScreen
        role="customer"
        shopName={shopProfile.shopName}
        defaultIdentifier={customerProfile.email}
        defaultDisplayName={customerProfile.fullName.split(' ')[0]}
        onLoginSuccess={() => onLoginChange?.(true)}
      />
    );
  }

  return (
    <div className="h-full flex flex-col relative bg-[var(--t-bg)] text-[var(--t-text)]">
      {/* Top Bar Contract: 3-zone header */}
      <header className="shrink-0 z-20 bg-[var(--t-card)] border-b border-[var(--t-border)] px-6 py-3.5 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => {
            setActiveTab('storefront');
            setStoreStep('list');
          }}
          className="font-editorial text-lg font-bold tracking-tight text-[var(--t-text)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {shopProfile.shopName}
        </button>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium">
          {(
            [
              { id: 'storefront', label: 'Browse Cakes' },
              { id: 'orders', label: 'My Orders' },
              { id: 'payments', label: 'Payment History' },
              { id: 'profile', label: 'Profile Details' },
            ] as const
          ).map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => {
                setActiveTab(nav.id);
                if (nav.id === 'storefront' && storeStep === 'confirmed') setStoreStep('list');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === nav.id
                  ? 'text-[var(--t-primary)] underline underline-offset-8 decoration-2'
                  : 'text-[var(--t-text-secondary)] hover:text-[var(--t-text)]'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{customerProfile.fullName.split(' ')[0]}</span>
          </button>
          {onLoginChange && (
            <button
              type="button"
              onClick={() => onLoginChange(false)}
              title="Sign out to view Customer Login"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--t-border)] text-[var(--t-text-secondary)] hover:text-[var(--t-text)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile Nav Strip inside narrow browser */}
      <div className="md:hidden flex items-center gap-1 px-4 py-2 bg-[var(--t-card)] border-b border-[var(--t-border)] overflow-x-auto">
        {(
          [
            { id: 'storefront', label: 'Cakes' },
            { id: 'orders', label: 'My Orders' },
            { id: 'payments', label: 'Payments' },
            { id: 'profile', label: 'Profile' },
          ] as const
        ).map((nav) => (
          <button
            key={nav.id}
            type="button"
            onClick={() => setActiveTab(nav.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === nav.id
                ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                : 'text-[var(--t-text-secondary)]'
            }`}
          >
            {nav.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* STOREFRONT PAGE 1: CATALOG LIST WITH PAGINATION */}
        {activeTab === 'storefront' && storeStep === 'list' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs text-[var(--t-muted)]">
                    {shopProfile.addressLine} · Open today 08:30 – 22:00
                  </div>
                  <h1 className="font-editorial text-2xl sm:text-[34px] leading-[1.15] font-semibold tracking-tight text-[var(--t-text)]">
                    Artisanal Celebration Cakes, Bulk Orders & Team Celebrations
                  </h1>
                  <p className="text-sm text-[var(--t-text-secondary)] leading-relaxed">
                    Browse all {products.length} fresh creations with full photo previews, click any item for its detailed page, customize weight & message, and track your orders live.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => products[0] && openProductDetailsPage(products[0])}
                    className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                  >
                    Order Signature Cake
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="px-4 py-2.5 text-xs font-medium rounded-lg border border-[var(--t-border)] text-[var(--t-text)] hover:bg-[var(--t-subtle)] cursor-pointer"
                  >
                    View My Orders ({myOrdersCount})
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 min-h-[240px]">
                <SmartImage
                  src={shopProfile.bannerUrl}
                  alt={shopProfile.shopName}
                  fallbackType="banner"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  'All',
                  'Cakes',
                  'Bakery Items',
                  'Party Supplies',
                  'Chocolates & Sweets',
                  'Party Combos',
                ].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        setCatalogPage(1);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                        category === cat
                          ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                          : 'bg-[var(--t-card)] border border-[var(--t-border)] text-[var(--t-text-secondary)]'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[var(--t-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCatalogPage(1);
                  }}
                  placeholder="Search cakes, pastries, candles, caps, spray..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[var(--t-card)] border border-[var(--t-border)] text-[var(--t-text)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {pagedCatalog.map((prod) => (
                <div
                  key={prod.id}
                  onClick={() => openProductDetailsPage(prod)}
                  className="group bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-[var(--t-primary)] hover:-translate-y-0.5 hover:shadow-md transition-all duration-150"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[var(--t-subtle)] overflow-hidden">
                      <SmartImage
                        src={prod.imageUrl}
                        alt={prod.name}
                        fallbackType="product"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--t-muted)]">
                        <span className="truncate">{prod.category}</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          {prod.rating}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--t-text)] line-clamp-1">{prod.name}</h3>
                      <p className="text-xs text-[var(--t-text-secondary)] line-clamp-2">
                        {prod.shortDesc}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 flex items-center justify-between border-t border-[var(--t-border)]">
                    <div className="tabular-nums">
                      <span className="text-sm font-mono font-semibold text-[var(--t-text)]">
                        {formatINR(prod.weights[0]?.price ?? 0)}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--t-muted)] line-through ml-1.5">
                        {formatINR(prod.originalPrice)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--t-primary)]">
                      <span>Details</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filteredCatalog.length}
              onPageChange={setCatalogPage}
            />
          </div>
        )}

        {/* STOREFRONT PAGE 2: PRODUCT DETAILS PAGE */}
        {activeTab === 'storefront' && storeStep === 'details' && selectedProduct && (
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => setStoreStep('list')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--t-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to All Products</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6">
              <div className="lg:col-span-5 space-y-3">
                <div className="aspect-square rounded-xl overflow-hidden border border-[var(--t-border)] bg-[var(--t-subtle)]">
                  <SmartImage
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    fallbackType="product"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--t-muted)] font-mono">
                  <span>SKU {selectedProduct.sku}</span>
                  <span>Stock: {selectedProduct.stockQty} ready</span>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div className="space-y-2">
                  <div className="text-xs text-[var(--t-muted)]">
                    {selectedProduct.category} · {selectedProduct.flavour}
                  </div>
                  <h1 className="text-2xl font-semibold text-[var(--t-text)]">
                    {selectedProduct.name}
                  </h1>
                  <p className="text-sm text-[var(--t-text-secondary)] leading-relaxed">
                    {selectedProduct.detailedDescription}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[var(--t-subtle)] p-4 rounded-xl">
                  <div>
                    <div className="font-semibold text-[var(--t-text)]">Key Ingredients</div>
                    <div className="text-[var(--t-text-secondary)] mt-0.5">
                      {selectedProduct.ingredients}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-[var(--t-text)]">Servings & Storage</div>
                    <div className="text-[var(--t-text-secondary)] mt-0.5">
                      {selectedProduct.servings} · {selectedProduct.shelfLife}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-[var(--t-text)]">
                    Choose Weight / Pack Size
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {selectedProduct.weights.map((w, idx) => (
                      <button
                        key={w.label}
                        type="button"
                        onClick={() => setWeightIdx(idx)}
                        className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                          weightIdx === idx
                            ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                            : 'border-[var(--t-border)] text-[var(--t-text)]'
                        }`}
                      >
                        <div className="font-medium">{w.label}</div>
                        <div className="font-mono font-semibold">{formatINR(w.price)}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setEggless(true)}
                    className={`py-2.5 rounded-lg border font-medium cursor-pointer ${
                      eggless
                        ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                        : 'border-[var(--t-border)] text-[var(--t-text-secondary)]'
                    }`}
                  >
                    100% Eggless
                  </button>
                  <button
                    type="button"
                    onClick={() => setEggless(false)}
                    className={`py-2.5 rounded-lg border font-medium cursor-pointer ${
                      !eggless
                        ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                        : 'border-[var(--t-border)] text-[var(--t-text-secondary)]'
                    }`}
                  >
                    Regular Sponge
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--t-border)]">
                  <div className="flex items-center gap-2 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-[var(--t-primary)]" />
                    <input
                      type="text"
                      value={pinCheck}
                      onChange={(e) => setPinCheck(e.target.value)}
                      className="w-24 px-2.5 py-1.5 font-mono rounded border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                      placeholder="PIN Code"
                    />
                    <span className={pinEligible ? 'text-emerald-600' : 'text-amber-600'}>
                      {pinEligible ? 'Delivery Available' : 'Store Pickup Only'}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={selectedProduct.stockQty <= 0}
                    onClick={() => setStoreStep('checkout')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer disabled:opacity-45"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Next: Customize & Checkout</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STOREFRONT PAGE 3: CUSTOMIZE & CHECKOUT PAGE */}
        {activeTab === 'storefront' && storeStep === 'checkout' && selectedProduct && (
          <form onSubmit={handleCheckout} className="space-y-6">
            <button
              type="button"
              onClick={() => setStoreStep('details')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--t-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Product Details</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-4 text-xs">
                <h2 className="text-lg font-semibold text-[var(--t-text)]">
                  Delivery, Customization & Payment
                </h2>

                <div>
                  <label className="block text-[11px] text-[var(--t-muted)] mb-1">
                    Custom Cake Message / Chocolate Plaque Note
                  </label>
                  <input
                    type="text"
                    value={cakeMsg}
                    onChange={(e) => setCakeMsg(e.target.value)}
                    placeholder="e.g. Happy Birthday Ananya!"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[var(--t-muted)] mb-1">Order Type</label>
                    <select
                      value={orderType}
                      onChange={(e) =>
                        setOrderType(e.target.value as 'Immediate' | 'Advance Pre-Booking')
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                    >
                      <option value="Immediate">Immediate Order</option>
                      <option value="Advance Pre-Booking">
                        Advance ({shopProfile.advanceBookingPercent}% deposit)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--t-muted)] mb-1">Fulfillment</label>
                    <select
                      value={fulfillment}
                      onChange={(e) => setFulfillment(e.target.value as FulfillmentType)}
                      className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                    >
                      <option value="Home Delivery">Home Delivery</option>
                      <option value="Store Pickup">Store Pickup</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--t-muted)] mb-1">
                      Payment Method
                    </label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Debit Card">Debit Card</option>
                      <option value="Cash on Delivery">Cash on Delivery</option>
                    </select>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[var(--t-subtle)] text-[var(--t-text-secondary)]">
                  <div className="font-semibold text-[var(--t-text)] mb-0.5">
                    Delivering to {customerProfile.addresses[0]?.label}
                  </div>
                  <div>
                    {customerProfile.addresses[0]?.line1}, {customerProfile.addresses[0]?.area},{' '}
                    {customerProfile.addresses[0]?.city} - {customerProfile.addresses[0]?.pinCode}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-4 text-xs">
                <div className="flex items-center gap-3 border-b border-[var(--t-border)] pb-3">
                  <SmartImage
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    fallbackType="product"
                    className="w-14 h-14 rounded-lg object-cover border border-[var(--t-border)] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[var(--t-text)]">{selectedProduct.name}</div>
                    <div className="text-[var(--t-muted)]">
                      {activeVariant?.label} · {eggless ? 'Eggless' : 'Regular'}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQty(Math.max(1, qty - 1))}
                        className="px-2 py-0.5 border border-[var(--t-border)] rounded cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-mono font-semibold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(qty + 1)}
                        className="px-2 py-0.5 border border-[var(--t-border)] rounded cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[var(--t-text-secondary)]">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--t-text-secondary)]">
                    <span>Delivery</span>
                    <span className="font-mono">
                      {deliveryCharge === 0 ? 'Free' : formatINR(deliveryCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--t-text-secondary)]">
                    <span>GST (5%)</span>
                    <span className="font-mono">{formatINR(tax)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-sm text-[var(--t-text)] border-t border-[var(--t-border)] pt-2">
                    <span>Grand Total</span>
                    <span className="font-mono">{formatINR(total)}</span>
                  </div>
                  <div
                    style={{ color: 'var(--t-success-text)' }}
                    className="flex justify-between font-semibold"
                  >
                    <span>Payable Now</span>
                    <span className="font-mono tabular-nums">{formatINR(paidNow)}</span>
                  </div>
                </div>

                <div
                  style={{ color: 'var(--t-success-text)' }}
                  className="flex items-center gap-1.5 text-[11px] font-medium"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>CakePay 360 Gateway · UPI QR/VPA, Cards, NetBanking & COD</span>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                >
                  Proceed to Payment Gateway · {formatINR(paidNow > 0 ? paidNow : total)}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* STOREFRONT PAGE 4: ORDER CONFIRMED */}
        {activeTab === 'storefront' && storeStep === 'confirmed' && confirmedOrder && (
          <div className="max-w-lg mx-auto bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <div className="space-y-1">
              <div className="text-xs font-mono text-[var(--t-muted)]">
                {confirmedOrder.orderNumber}
              </div>
              <h2 className="text-xl font-semibold text-[var(--t-text)]">
                Order Sent to {shopProfile.shopName}!
              </h2>
              <p className="text-sm text-[var(--t-text-secondary)]">
                {confirmedOrder.paid > 0
                  ? `Paid ${formatINR(confirmedOrder.paid)} via ${confirmedOrder.method} (${confirmedOrder.gatewayRef}). `
                  : `COD Total ${formatINR(confirmedOrder.total)}. `}
                Status is currently Waiting for Shop Confirmation. Track live progress below.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStoreStep('list');
                  setActiveTab('orders');
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
              >
                Track Live in My Orders
              </button>
              <button
                type="button"
                onClick={() => setStoreStep('list')}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <OrdersView
            perspective="customer"
            orders={orders}
            shopProfile={shopProfile}
            contained
            onInspectPayment={(payId) => {
              setFocusedPaymentId(payId);
              setActiveTab('payments');
            }}
          />
        )}

        {activeTab === 'payments' && (
          <PaymentHistoryView
            perspective="customer"
            payments={payments}
            shopProfile={shopProfile}
            contained
            initialStatusFilter="All"
            focusedPaymentId={focusedPaymentId}
            onClearFocus={() => setFocusedPaymentId(null)}
            onSettleBalance={onSettleBalance}
            onAddPayment={onAddPayment}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            perspective="customer"
            customerProfile={customerProfile}
            shopProfile={shopProfile}
            onUpdateCustomerProfile={onUpdateCustomerProfile}
            onUpdateShopProfile={onUpdateShopProfile}
            ordersCount={myOrdersCount}
            totalSpentOrCollected={myPaidTotal}
          />
        )}
      </div>
      </div>

      {selectedProduct && activeVariant && (
        <PaymentGatewayModal
          isOpen={showGatewayModal}
          contained
          amount={paidNow > 0 ? paidNow : total}
          orderSummary={`${selectedProduct.name} (${activeVariant.label} × ${qty}) · ${orderType}`}
          customerName={customerProfile.fullName}
          customerPhone={customerProfile.mobile}
          shopName={shopProfile.shopName}
          initialMethod={payMethod}
          allowCod={orderType === 'Immediate' && shopProfile.codEnabled}
          onClose={() => setShowGatewayModal(false)}
          onPaymentSuccess={(result) => finalizeWebOrder(result.method, result.gatewayRef)}
        />
      )}
    </div>
  );
}
