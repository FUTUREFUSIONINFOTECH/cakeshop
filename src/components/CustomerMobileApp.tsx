import { useMemo, useState } from 'react';
import {
  Search,
  Home,
  PackageCheck,
  CreditCard,
  User,
  CheckCircle2,
  Clock,
  MapPin,
  ShoppingBag,
  Star,
  ChevronLeft,
  ChevronRight,
  Navigation,
  LogOut,
  ShieldCheck,
  Store,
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
import { PaginationBar } from './PaginationBar';
import { PaymentGatewayModal } from './PaymentGatewayModal';
import { LiveOrderTrackingModal } from './LiveOrderTrackingModal';
import { DemoLoginScreen } from './DemoLoginScreen';

interface CustomerMobileAppProps {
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
  onUpdateCustomerProfile: (updated: CustomerProfile) => void;
}

type MobileTab = 'shop' | 'orders' | 'payments' | 'profile';
type ShopStep = 'list' | 'details' | 'checkout' | 'confirmed';

export function CustomerMobileApp({
  customerProfile,
  shopProfile,
  products,
  payments,
  orders,
  isLoggedIn = true,
  onLoginChange,
  onPlaceCustomerOrder,
  onSettleBalance,
  onUpdateCustomerProfile,
}: CustomerMobileAppProps) {
  const [tab, setTab] = useState<MobileTab>('shop');
  const [shopStep, setShopStep] = useState<ShopStep>('list');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [catalogPage, setCatalogPage] = useState(1);
  const [ordersPage, setOrdersPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);

  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [selectedWeightIdx, setSelectedWeightIdx] = useState(1);
  const [eggless, setEggless] = useState(true);
  const [qty, setQty] = useState(1);
  const [customMessage, setCustomMessage] = useState('');
  const [orderType, setOrderType] = useState<'Immediate' | 'Advance Pre-Booking'>('Immediate');
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('Home Delivery');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [placedOrderInfo, setPlacedOrderInfo] = useState<{
    orderNumber: string;
    paid: number;
    total: number;
    gatewayRef: string;
    method: PaymentMethod;
  } | null>(null);
  const [showCheckoutGateway, setShowCheckoutGateway] = useState(false);
  const [settleGatewayTarget, setSettleGatewayTarget] = useState<{
    paymentId: string;
    amount: number;
    summary: string;
  } | null>(null);
  const [trackingOrderNum, setTrackingOrderNum] = useState<string | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(customerProfile.fullName);
  const [draftMobile, setDraftMobile] = useState(customerProfile.mobile);
  const [draftEmail, setDraftEmail] = useState(customerProfile.email);

  const myPayments = useMemo(
    () => payments.filter((p) => p.customerId === 'CUST-2048'),
    [payments]
  );

  const myOrders = useMemo(
    () => orders.filter((o) => o.customerName.includes('Keerthana')),
    [orders]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = category === 'All' || p.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.flavour.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, category, search]);

  const catalogPageSize = 4;
  const catalogTotalPages = Math.max(1, Math.ceil(filteredProducts.length / catalogPageSize));
  const safeCatalogPage = Math.min(catalogPage, catalogTotalPages);
  const pagedProducts = filteredProducts.slice(
    (safeCatalogPage - 1) * catalogPageSize,
    safeCatalogPage * catalogPageSize
  );

  const ordersPageSize = 3;
  const ordersTotalPages = Math.max(1, Math.ceil(myOrders.length / ordersPageSize));
  const pagedOrders = myOrders.slice(
    (Math.min(ordersPage, ordersTotalPages) - 1) * ordersPageSize,
    Math.min(ordersPage, ordersTotalPages) * ordersPageSize
  );

  const paymentsPageSize = 4;
  const paymentsTotalPages = Math.max(1, Math.ceil(myPayments.length / paymentsPageSize));
  const pagedPayments = myPayments.slice(
    (Math.min(paymentsPage, paymentsTotalPages) - 1) * paymentsPageSize,
    Math.min(paymentsPage, paymentsTotalPages) * paymentsPageSize
  );

  const handleOpenProductPage = (product: CatalogProduct) => {
    setSelectedProduct(product);
    setSelectedWeightIdx(Math.min(1, product.weights.length - 1));
    setEggless(true);
    setQty(1);
    setCustomMessage('');
    setOrderType(product.prepHours >= 12 ? 'Advance Pre-Booking' : 'Immediate');
    setShopStep('details');
  };

  const activeVariant = selectedProduct
    ? selectedProduct.weights[selectedWeightIdx] ?? selectedProduct.weights[0]
    : null;
  const checkoutSubtotal = (activeVariant?.price ?? 0) * qty;
  const checkoutDelivery =
    fulfillment === 'Home Delivery' && checkoutSubtotal < shopProfile.freeDeliveryThreshold
      ? shopProfile.baseDeliveryCharge
      : 0;
  const checkoutTax = Math.round(checkoutSubtotal * 0.05);
  const checkoutTotal = checkoutSubtotal + checkoutDelivery + checkoutTax;
  const checkoutPaid =
    orderType === 'Advance Pre-Booking'
      ? Math.round((checkoutTotal * shopProfile.advanceBookingPercent) / 100)
      : payMethod === 'Cash on Delivery'
        ? 0
        : checkoutTotal;

  const trackedOrder = useMemo(
    () => (trackingOrderNum ? orders.find((o) => o.orderNumber === trackingOrderNum) ?? null : null),
    [orders, trackingOrderNum]
  );

  const handleCheckoutProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !activeVariant) return;
    setShowCheckoutGateway(true);
  };

  const finalizeMobileOrder = (finalMethod: PaymentMethod, gatewayRef: string) => {
    if (!selectedProduct || !activeVariant) return;
    const isAdvance = orderType === 'Advance Pre-Booking';
    const actualPaid =
      isAdvance
        ? Math.round((checkoutTotal * shopProfile.advanceBookingPercent) / 100)
        : finalMethod === 'Cash on Delivery'
          ? 0
          : checkoutTotal;
    const remaining = Math.max(0, checkoutTotal - actualPaid);

    const now = new Date();
    const orderNum = `ORD-360-${Math.floor(8900 + Math.random() * 999)}`;
    const payId = `PAY-${Math.floor(92000 + Math.random() * 7999)}`;
    const invNum = `INV-2026-${Math.floor(4500 + Math.random() * 499)}`;

    const defaultAddr = customerProfile.addresses[0];
    const formattedAddr = defaultAddr
      ? `${defaultAddr.line1}, ${defaultAddr.area}, ${defaultAddr.city} - ${defaultAddr.pinCode}`
      : 'Flat 4B, Lotus Enclave, Adyar, Chennai - 600020';

    const newPayment: PaymentTransaction = {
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
      subtotal: checkoutSubtotal,
      discount: 0,
      deliveryCharge: checkoutDelivery,
      taxAmount: checkoutTax,
      totalAmount: checkoutTotal,
      paidAmount: actualPaid,
      remainingBalance: remaining,
      status: remaining === 0 ? 'Fully Paid' : isAdvance ? 'Advance Paid' : 'Pending',
      notes: customMessage ? `Message on cake: "${customMessage}"` : 'Ordered via Customer Mobile App.',
      items: [
        {
          name: selectedProduct.name,
          variant: `${activeVariant.label} · ${eggless ? 'Eggless' : 'Regular'}`,
          qty,
          unitPrice: activeVariant.price,
          total: checkoutSubtotal,
        },
      ],
    };

    const newOrder: OrderRecord = {
      orderNumber: orderNum,
      customerName: customerProfile.fullName,
      customerPhone: customerProfile.mobile,
      orderType: orderType as OrderType,
      fulfillmentType: fulfillment,
      status: 'Order Placed',
      orderDate: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      scheduledDateTime: isAdvance ? '15 Dec 2026 · 05:00 PM' : 'Today · Within 90 mins',
      itemSummary: `${selectedProduct.name} (${activeVariant.label} × ${qty})`,
      customizationSummary: `${eggless ? 'Eggless' : 'Regular'}${customMessage ? ` · "${customMessage}"` : ''}`,
      totalAmount: checkoutTotal,
      paidAmount: actualPaid,
      remainingBalance: remaining,
      paymentStatus: newPayment.status,
      paymentId: payId,
      deliveryAddress: fulfillment === 'Home Delivery' ? formattedAddr : undefined,
      pickupCode: fulfillment === 'Store Pickup' ? `PICK-${orderNum.slice(-4)}` : undefined,
      handoverOtp:
        fulfillment === 'Home Delivery'
          ? String(Math.floor(1000 + Math.random() * 8999))
          : undefined,
    };

    onPlaceCustomerOrder(newPayment, newOrder, [{ productId: selectedProduct.id, qty }]);
    setShowCheckoutGateway(false);
    setPlacedOrderInfo({
      orderNumber: orderNum,
      paid: actualPaid,
      total: checkoutTotal,
      gatewayRef,
      method: finalMethod,
    });
    setShopStep('confirmed');
  };

  const handleSaveMobileProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCustomerProfile({
      ...customerProfile,
      fullName: draftName.trim() || customerProfile.fullName,
      mobile: draftMobile.trim() || customerProfile.mobile,
      email: draftEmail.trim() || customerProfile.email,
    });
    setEditingProfile(false);
  };

  if (!isLoggedIn) {
    return (
      <DemoLoginScreen
        role="customer"
        shopName={shopProfile.shopName}
        compact
        defaultIdentifier={customerProfile.email}
        defaultDisplayName={customerProfile.fullName.split(' ')[0]}
        onLoginSuccess={() => onLoginChange?.(true)}
      />
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col relative">
      {/* Compact App Header */}
      <div className="shrink-0 px-4 py-3 bg-[var(--t-card)] border-b border-[var(--t-border)] flex items-center justify-between">
        <div>
          <div className="text-[11px] text-[var(--t-muted)]">{shopProfile.shopName}</div>
          <div className="font-editorial text-[15px] font-bold text-[var(--t-text)]">Cake Shop 360</div>
        </div>
        <div className="flex items-center gap-2">
          {onLoginChange && (
            <button
              type="button"
              onClick={() => onLoginChange(false)}
              title="Demo Sign Out"
              className="p-1.5 rounded-lg text-[var(--t-muted)] hover:text-[var(--t-primary)] hover:bg-[var(--t-subtle)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('profile')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <SmartImage
              src={customerProfile.avatarUrl}
              alt={customerProfile.fullName}
              fallbackType="avatar"
              className="w-7 h-7 rounded-full object-cover border border-[var(--t-border)]"
            />
          </button>
        </div>
      </div>

      {/* Scrollable Mobile Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {/* TAB 1: SHOP (Page-by-Page Flow: List -> Details -> Checkout -> Confirmed) */}
        {tab === 'shop' && shopStep === 'list' && (
          <>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--t-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCatalogPage(1);
                }}
                placeholder="Search cakes, pastries, caps, candles, spray..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg text-[var(--t-text)] placeholder:text-[var(--t-muted)] focus:outline-none"
              />
            </div>

            <div className="relative h-28 rounded-xl overflow-hidden border border-[var(--t-border)]">
              <SmartImage
                src={shopProfile.bannerUrl}
                alt={shopProfile.shopName}
                fallbackType="banner"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-2.5 left-3 right-3 text-white">
                <div className="text-[10px] text-slate-200">
                  {shopProfile.city} · Rating {shopProfile.shopRating}
                </div>
                <div className="text-sm font-semibold">{shopProfile.shopName}</div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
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
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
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

            <div className="space-y-3">
              {pagedProducts.map((prod) => (
                <div
                  key={prod.id}
                  onClick={() => handleOpenProductPage(prod)}
                  className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-2xl p-3 flex gap-3 cursor-pointer hover:border-[var(--t-primary)] active:scale-[0.99] transition-all duration-150"
                >
                  <SmartImage
                    src={prod.imageUrl}
                    alt={prod.name}
                    fallbackType="product"
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-[var(--t-border)]"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] text-[var(--t-muted)]">
                        {prod.category} · {prod.flavour}
                      </div>
                      <div className="text-xs font-semibold text-[var(--t-text)] line-clamp-2 mt-0.5">
                        {prod.name}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1.5">
                      <span className="text-xs font-mono tabular-nums font-semibold text-[var(--t-text)]">
                        {formatINR(prod.weights[0]?.price ?? 0)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--t-primary)]">
                        <span>View Details</span>
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <PaginationBar
              compact
              page={safeCatalogPage}
              totalPages={catalogTotalPages}
              onPageChange={setCatalogPage}
            />
          </>
        )}

        {/* PAGE 2: PRODUCT DETAILS PAGE */}
        {tab === 'shop' && shopStep === 'details' && selectedProduct && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setShopStep('list')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--t-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Cakes</span>
            </button>

            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[var(--t-border)] bg-[var(--t-subtle)]">
              <SmartImage
                src={selectedProduct.imageUrl}
                alt={selectedProduct.name}
                fallbackType="product"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[var(--t-muted)]">
                <span>
                  {selectedProduct.category} · {selectedProduct.flavour}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                  {selectedProduct.rating}
                </span>
              </div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">
                {selectedProduct.name}
              </h2>
              <p className="text-xs text-[var(--t-text-secondary)] leading-relaxed">
                {selectedProduct.detailedDescription}
              </p>
            </div>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 space-y-1.5 text-[11px]">
              <div>
                <span className="font-semibold text-[var(--t-text)]">Ingredients: </span>
                <span className="text-[var(--t-text-secondary)]">{selectedProduct.ingredients}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-[var(--t-muted)]">Servings: {selectedProduct.servings}</span>
                <span className="text-[var(--t-muted)]">Shelf life: {selectedProduct.shelfLife}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[var(--t-text)]">Select Weight / Pack</div>
              <div className="grid grid-cols-2 gap-2">
                {selectedProduct.weights.map((w, idx) => (
                  <button
                    key={w.label}
                    type="button"
                    onClick={() => setSelectedWeightIdx(idx)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium border text-left cursor-pointer ${
                      selectedWeightIdx === idx
                        ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                        : 'border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]'
                    }`}
                  >
                    <div>{w.label}</div>
                    <div className="font-mono text-[11px]">{formatINR(w.price)}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setEggless(true)}
                className={`py-2 rounded-lg border font-medium cursor-pointer ${
                  eggless
                    ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                    : 'border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text-secondary)]'
                }`}
              >
                100% Eggless
              </button>
              <button
                type="button"
                onClick={() => setEggless(false)}
                className={`py-2 rounded-lg border font-medium cursor-pointer ${
                  !eggless
                    ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                    : 'border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text-secondary)]'
                }`}
              >
                Regular
              </button>
            </div>

            <button
              type="button"
              disabled={selectedProduct.stockQty <= 0}
              onClick={() => setShopStep('checkout')}
              className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>
                {selectedProduct.stockQty <= 0
                  ? 'Currently Out of Stock'
                  : `Next: Customize & Checkout · ${formatINR(activeVariant?.price ?? 0)}`}
              </span>
            </button>
          </div>
        )}

        {/* PAGE 3: CUSTOMIZE & CHECKOUT PAGE */}
        {tab === 'shop' && shopStep === 'checkout' && selectedProduct && (
          <form onSubmit={handleCheckoutProduct} className="space-y-3.5">
            <button
              type="button"
              onClick={() => setShopStep('details')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--t-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Product Details</span>
            </button>

            <h2 className="text-base font-semibold text-[var(--t-text)]">
              Customize & Checkout
            </h2>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 flex items-center gap-3">
              <SmartImage
                src={selectedProduct.imageUrl}
                alt={selectedProduct.name}
                fallbackType="product"
                className="w-12 h-12 rounded-lg object-cover border border-[var(--t-border)] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-[var(--t-text)] truncate">
                  {selectedProduct.name}
                </div>
                <div className="text-[11px] text-[var(--t-muted)]">
                  {activeVariant?.label} · {eggless ? 'Eggless' : 'Regular'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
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

            <input
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Cake message (e.g. Happy Birthday!)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
            />

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <select
                value={orderType}
                onChange={(e) => setOrderType(e.target.value as 'Immediate' | 'Advance Pre-Booking')}
                className="px-2.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
              >
                <option value="Immediate">Immediate Order</option>
                <option value="Advance Pre-Booking">
                  Advance ({shopProfile.advanceBookingPercent}%)
                </option>
              </select>
              <select
                value={fulfillment}
                onChange={(e) => setFulfillment(e.target.value as FulfillmentType)}
                className="px-2.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
              >
                <option value="Home Delivery">Home Delivery</option>
                <option value="Store Pickup">Store Pickup</option>
              </select>
            </div>

            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
            >
              <option value="UPI">Pay via UPI</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Cash on Delivery">Cash on Delivery</option>
            </select>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-[var(--t-muted)]">
                <span>Item Subtotal</span>
                <span className="font-mono">{formatINR(checkoutSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[var(--t-muted)]">
                <span>Delivery + 5% GST</span>
                <span className="font-mono">{formatINR(checkoutDelivery + checkoutTax)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[var(--t-text)] border-t border-[var(--t-border)] pt-1.5">
                <span>Payable Now</span>
                <span className="font-mono">{formatINR(checkoutPaid)}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Secured by CakePay 360 · UPI, Cards, NetBanking & COD</span>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
            >
              Proceed to Payment Gateway · {formatINR(checkoutPaid > 0 ? checkoutPaid : checkoutTotal)}
            </button>
          </form>
        )}

        {/* PAGE 4: ORDER CONFIRMED */}
        {tab === 'shop' && shopStep === 'confirmed' && placedOrderInfo && (
          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <div className="space-y-1">
              <div className="text-xs font-mono text-[var(--t-muted)]">
                {placedOrderInfo.orderNumber}
              </div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">
                Order Sent to Shop!
              </h2>
              <p className="text-xs text-[var(--t-text-secondary)]">
                {placedOrderInfo.paid > 0
                  ? `Paid ${formatINR(placedOrderInfo.paid)} via ${placedOrderInfo.method} (${placedOrderInfo.gatewayRef}). `
                  : `COD Total ${formatINR(placedOrderInfo.total)}. `}
                Waiting for shopkeeper confirmation.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShopStep('list');
                  setTab('orders');
                  setTrackingOrderNum(placedOrderInfo.orderNumber);
                }}
                className="py-2 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
              >
                Track Live Order
              </button>
              <button
                type="button"
                onClick={() => setShopStep('list')}
                className="py-2 rounded-lg text-xs font-medium border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
              >
                Browse More
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: MY ORDERS (Replaced Reports with My Orders + Pagination) */}
        {tab === 'orders' && (
          <div className="space-y-3.5">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">My Orders</h2>
              <p className="text-[11px] text-[var(--t-muted)]">
                Track live order status, pre-bookings, group & bulk orders
              </p>
            </div>

            {pagedOrders.map((ord) => {
              const progressStep =
                ord.status === 'Cancelled'
                  ? 0
                  : ord.status === 'Order Placed'
                    ? 1
                    : ord.status === 'Confirmed'
                      ? 2
                      : ord.status === 'Preparing'
                        ? 3
                        : ord.status === 'Out for Delivery' || ord.status === 'Ready for Pickup'
                          ? 4
                          : 5;

              return (
                <div
                  key={ord.orderNumber}
                  className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-semibold text-[var(--t-text)]">
                      {ord.orderNumber}
                    </span>
                    <span
                      className={`font-semibold ${
                        ord.status === 'Order Placed'
                          ? 'text-amber-600'
                          : ord.status === 'Cancelled'
                            ? 'text-rose-600'
                            : ord.status === 'Out for Delivery' || ord.status === 'Delivered' || ord.status === 'Completed'
                              ? 'text-emerald-600'
                              : 'text-[var(--t-primary)]'
                      }`}
                    >
                      {ord.status === 'Order Placed' ? 'Waiting Shop Confirmation' : ord.status}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[var(--t-text)]">{ord.itemSummary}</div>
                  {ord.customizationSummary && (
                    <div className="text-[11px] text-[var(--t-muted)]">{ord.customizationSummary}</div>
                  )}

                  {ord.fulfillmentType !== 'Counter Sale' && ord.status !== 'Cancelled' && (
                    <div className="space-y-1.5 pt-0.5">
                      <div className="grid grid-cols-5 gap-1">
                        {[1, 2, 3, 4, 5].map((seg) => (
                          <div
                            key={seg}
                            style={
                              seg <= progressStep
                                ? { backgroundColor: 'var(--t-primary)' }
                                : undefined
                            }
                            className={`h-1.5 rounded-full ${
                              seg <= progressStep ? '' : 'bg-[var(--t-subtle)]'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[var(--t-muted)]">
                        <span>
                          {ord.status === 'Out for Delivery' && ord.deliveryPartnerName
                            ? `Rider ${ord.deliveryPartnerName} · ${ord.deliveryEtaMins ?? 14}m away`
                            : ord.status === 'Ready for Pickup' && ord.pickupCode
                              ? `Ready at desk · Code ${ord.pickupCode}`
                              : ord.status === 'Order Placed'
                                ? 'Awaiting shopkeeper confirmation'
                                : `Scheduled: ${ord.scheduledDateTime}`}
                        </span>
                        {ord.fulfillmentType === 'Home Delivery' &&
                          (ord.handoverOtp || ord.orderNumber.slice(-4)) &&
                          ord.status !== 'Delivered' &&
                          ord.status !== 'Completed' && (
                            <span className="font-mono font-semibold text-[var(--t-primary)]">
                              Handover OTP: {ord.handoverOtp || ord.orderNumber.slice(-4)}
                            </span>
                          )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-[var(--t-muted)] border-t border-[var(--t-border)] pt-2">
                    <span>
                      {ord.orderType} · {ord.fulfillmentType}
                    </span>
                    <span className="font-mono font-semibold text-[var(--t-text)]">
                      {formatINR(ord.totalAmount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    {ord.fulfillmentType !== 'Counter Sale' && (
                      <button
                        type="button"
                        onClick={() => setTrackingOrderNum(ord.orderNumber)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--t-primary-soft)] text-[var(--t-primary)] font-semibold cursor-pointer"
                      >
                        {ord.fulfillmentType === 'Store Pickup' ? (
                          <Store className="w-3 h-3" />
                        ) : (
                          <Navigation className="w-3 h-3" />
                        )}
                        <span>
                          {ord.fulfillmentType === 'Store Pickup' ? 'Pickup Status' : 'Live Track Order'}
                        </span>
                      </button>
                    )}

                  {ord.remainingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettleGatewayTarget({
                          paymentId: ord.paymentId,
                          amount: ord.remainingBalance,
                          summary: `Balance for ${ord.orderNumber}`,
                        })
                      }
                      className="ml-auto px-2.5 py-1 rounded-md bg-[var(--t-primary)] text-[var(--t-primary-text)] font-medium cursor-pointer"
                    >
                      Pay {formatINR(ord.remainingBalance)}
                    </button>
                  )}
                </div>
              </div>
              );
            })}

            <PaginationBar
              compact
              page={Math.min(ordersPage, ordersTotalPages)}
              totalPages={ordersTotalPages}
              onPageChange={setOrdersPage}
            />
          </div>
        )}

        {/* TAB 3: PAYMENTS (with Pagination) */}
        {tab === 'payments' && (
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">Payment History</h2>
              <p className="text-[11px] text-[var(--t-muted)]">
                Invoices, advance deposits & pending balances
              </p>
            </div>

            {pagedPayments.map((pay) => (
              <div
                key={pay.id}
                className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[var(--t-text)]">
                    {pay.invoiceNumber}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${
                      pay.status === 'Fully Paid'
                        ? 'text-emerald-600'
                        : pay.status === 'Refunded'
                          ? 'text-rose-600'
                          : 'text-amber-600'
                    }`}
                  >
                    {pay.status === 'Fully Paid' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {pay.status}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--t-muted)]">
                  {pay.dateTime} · {pay.paymentMethod}
                </div>
                <div className="flex items-center justify-between border-t border-[var(--t-border)] pt-2 text-xs">
                  <div>
                    <span className="text-[var(--t-muted)]">Paid </span>
                    <span className="font-mono font-semibold text-[var(--t-text)]">
                      {formatINR(pay.paidAmount)}
                    </span>
                    {pay.remainingBalance > 0 && (
                      <span className="font-mono text-amber-600 ml-2">
                        (Due {formatINR(pay.remainingBalance)})
                      </span>
                    )}
                  </div>
                  {pay.remainingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettleGatewayTarget({
                          paymentId: pay.id,
                          amount: pay.remainingBalance,
                          summary: `Balance for ${pay.invoiceNumber}`,
                        })
                      }
                      className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                    >
                      Pay Due
                    </button>
                  )}
                </div>
              </div>
            ))}

            <PaginationBar
              compact
              page={Math.min(paymentsPage, paymentsTotalPages)}
              totalPages={paymentsTotalPages}
              onPageChange={setPaymentsPage}
            />
          </div>
        )}

        {/* TAB 4: PROFILE */}
        {tab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 flex items-center gap-3.5">
              <SmartImage
                src={customerProfile.avatarUrl}
                alt={customerProfile.fullName}
                fallbackType="avatar"
                className="w-14 h-14 rounded-xl object-cover border border-[var(--t-border)] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[var(--t-text)] truncate">
                  {customerProfile.fullName}
                </div>
                <div className="text-xs font-mono text-[var(--t-muted)] truncate">
                  {customerProfile.mobile}
                </div>
                <div className="text-[11px] text-[var(--t-muted)] truncate">
                  {customerProfile.email}
                </div>
              </div>
            </div>

            {editingProfile ? (
              <form
                onSubmit={handleSaveMobileProfile}
                className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-3 text-xs"
              >
                <div className="font-semibold text-[var(--t-text)]">Edit Profile Details</div>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
                <input
                  type="text"
                  value={draftMobile}
                  onChange={(e) => setDraftMobile(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] font-mono"
                />
                <input
                  type="email"
                  value={draftEmail}
                  onChange={(e) => setDraftEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="px-3 py-1.5 rounded-md border border-[var(--t-border)] text-[var(--t-text-secondary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-md bg-[var(--t-primary)] text-[var(--t-primary-text)] font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--t-text)]">Account Details</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(customerProfile.fullName);
                      setDraftMobile(customerProfile.mobile);
                      setDraftEmail(customerProfile.email);
                      setEditingProfile(true);
                    }}
                    className="font-medium text-[var(--t-primary)] cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--t-muted)]">Member ID</span>
                  <span className="font-mono text-[var(--t-text)]">{customerProfile.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--t-muted)]">Dietary Preference</span>
                  <span className="text-[var(--t-text)]">{customerProfile.dietaryPreference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--t-muted)]">Default Pay Mode</span>
                  <span className="text-[var(--t-text)]">{customerProfile.defaultPaymentMethod}</span>
                </div>
              </div>
            )}

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[var(--t-text)]">Saved Addresses</div>
              {customerProfile.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="border-t border-[var(--t-border)] pt-2.5 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between font-medium text-[var(--t-text)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[var(--t-primary)]" />
                      {addr.label}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--t-muted)]">
                      {addr.pinCode}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--t-muted)]">
                    {addr.line1}, {addr.area}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Thumb Navigation: Shop | My Orders | Payments | Profile */}
      <nav
        className="shrink-0 h-15 px-2 bg-[var(--t-card)] border-t border-[var(--t-border)] grid grid-cols-4 items-center"
        aria-label="Customer mobile navigation"
      >
        {(
          [
            { id: 'shop', label: 'Shop', icon: Home },
            { id: 'orders', label: 'My Orders', icon: PackageCheck },
            { id: 'payments', label: 'Payments', icon: CreditCard },
            { id: 'profile', label: 'Profile', icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id === 'shop' && shopStep === 'confirmed') setShopStep('list');
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[var(--t-primary)]' : 'text-[var(--t-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={active ? 2.25 : 1.75} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Contained Payment Gateway for Mobile Checkout */}
      {selectedProduct && activeVariant && (
        <PaymentGatewayModal
          isOpen={showCheckoutGateway}
          contained
          amount={checkoutPaid > 0 ? checkoutPaid : checkoutTotal}
          orderSummary={`${selectedProduct.name} (${activeVariant.label} × ${qty}) · ${orderType}`}
          customerName={customerProfile.fullName}
          customerPhone={customerProfile.mobile}
          shopName={shopProfile.shopName}
          initialMethod={payMethod}
          allowCod={orderType === 'Immediate' && shopProfile.codEnabled}
          onClose={() => setShowCheckoutGateway(false)}
          onPaymentSuccess={(result) => finalizeMobileOrder(result.method, result.gatewayRef)}
        />
      )}

      {/* Contained Payment Gateway for Balance Due Settlement */}
      {settleGatewayTarget && (
        <PaymentGatewayModal
          isOpen={true}
          contained
          amount={settleGatewayTarget.amount}
          orderSummary={settleGatewayTarget.summary}
          customerName={customerProfile.fullName}
          customerPhone={customerProfile.mobile}
          shopName={shopProfile.shopName}
          initialMethod="UPI"
          allowCod={false}
          onClose={() => setSettleGatewayTarget(null)}
          onPaymentSuccess={(result) => {
            onSettleBalance(settleGatewayTarget.paymentId, settleGatewayTarget.amount, result.method);
            setSettleGatewayTarget(null);
          }}
        />
      )}

      {/* Contained Live Order Tracking Modal */}
      <LiveOrderTrackingModal
        order={trackedOrder}
        shopProfile={shopProfile}
        perspective="customer"
        contained
        onClose={() => setTrackingOrderNum(null)}
      />
    </div>
  );
}
