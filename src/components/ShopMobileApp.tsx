import { useMemo, useState } from 'react';
import {
  BarChart2,
  ClipboardList,
  CreditCard,
  Store,
  CheckCircle2,
  Clock,
  Plus,
  Minus,
  X,
  Calculator,
  Boxes,
  Search,
  LogOut,
  Navigation,
  ShieldCheck,
  Eye,
  Printer,
  Users,
  Briefcase,
  Trash2,
} from 'lucide-react';
import {
  CatalogProduct,
  OrderLifecycleStatus,
  OrderRecord,
  PaymentMethod,
  PaymentTransaction,
  RawMaterialItem,
  ShopOwnerProfile,
  StaffMember,
  StaffRole,
} from '../types/cakeshop';
import { SALES_SERIES_BY_RANGE } from '../data/mockData';
import { formatCompactINR, formatINR } from '../utils/formatters';
import { SmartImage } from './SmartImage';
import { PaginationBar } from './PaginationBar';
import { DemoLoginScreen } from './DemoLoginScreen';
import { LiveOrderTrackingModal } from './LiveOrderTrackingModal';
import { ImageUploadField, STUDIO_PRESET_IMAGES } from './ImageUploadField';

interface ShopMobileAppProps {
  shopProfile: ShopOwnerProfile;
  payments: PaymentTransaction[];
  orders: OrderRecord[];
  products: CatalogProduct[];
  rawMaterials: RawMaterialItem[];
  isLoggedIn?: boolean;
  onLoginChange?: (loggedIn: boolean) => void;
  onSettleBalance: (paymentId: string, amount: number, method: PaymentMethod) => void;
  onCompletePosSale: (
    payment: PaymentTransaction,
    soldItems: { productId: string; qty: number }[]
  ) => void;
  onAddProduct: (product: CatalogProduct) => void;
  onAdjustProductStock: (productId: string, delta: number) => void;
  onRestockRawMaterial: (materialId: string, addQty: number) => void;
  onAddRawMaterial?: (material: RawMaterialItem) => void;
  onAdjustRawMaterialStock?: (materialId: string, delta: number) => void;
  onAdvanceOrderStatus: (orderNumber: string, nextStatus: OrderLifecycleStatus) => void;
  onRejectOrder?: (orderNumber: string, reason: string) => void;
  onUpdateShopProfile?: (updated: ShopOwnerProfile) => void;
}

type ShopMobileTab = 'reports' | 'pos' | 'catalog' | 'orders' | 'payments' | 'profile';

function getMobileOrderAction(
  order: OrderRecord
): { next: OrderLifecycleStatus; label: string } | null {
  switch (order.status) {
    case 'Order Placed':
      return { next: 'Confirmed', label: 'Accept & Confirm' };
    case 'Confirmed':
      return { next: 'Preparing', label: 'Start Preparing' };
    case 'Preparing':
      return order.fulfillmentType === 'Store Pickup'
        ? { next: 'Ready for Pickup', label: 'Ready Pickup' }
        : { next: 'Out for Delivery', label: 'Dispatch' };
    case 'Ready for Pickup':
      return order.fulfillmentType === 'Store Pickup'
        ? { next: 'Completed', label: 'Picked Up' }
        : { next: 'Out for Delivery', label: 'Dispatch' };
    case 'Out for Delivery':
      return { next: 'Delivered', label: 'Mark Delivered' };
    default:
      return null;
  }
}

export function ShopMobileApp({
  shopProfile,
  payments,
  orders,
  products,
  rawMaterials,
  isLoggedIn = true,
  onLoginChange,
  onSettleBalance,
  onCompletePosSale,
  onAddProduct,
  onAdjustProductStock,
  onRestockRawMaterial,
  onAddRawMaterial,
  onAdjustRawMaterialStock,
  onAdvanceOrderStatus,
  onRejectOrder,
  onUpdateShopProfile,
}: ShopMobileAppProps) {
  const [tab, setTab] = useState<ShopMobileTab>('reports');
  const [catalogMode, setCatalogMode] = useState<'products' | 'inventory' | 'raw'>('products');

  // Pagination states
  const [posPage, setPosPage] = useState(1);
  const [catalogPage, setCatalogPage] = useState(1);
  const [ordersPage, setOrdersPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);

  // POS Mobile Cart state
  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState<{ product: CatalogProduct; qty: number }[]>([]);
  const [posCustomer, setPosCustomer] = useState('Walk-in Customer');
  const [posMethod, setPosMethod] = useState<PaymentMethod>('UPI');
  const [posSuccess, setPosSuccess] = useState<string | null>(null);
  const [showMobileBillPreview, setShowMobileBillPreview] = useState(false);

  // Mobile Add Product Modal
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<CatalogProduct['category']>('Cakes');
  const [newFlavour, setNewFlavour] = useState('');
  const [newPrice, setNewPrice] = useState('790');
  const [newStock, setNewStock] = useState('10');
  const [newImage, setNewImage] = useState(STUDIO_PRESET_IMAGES[0].url);
  const [trackingOrderNum, setTrackingOrderNum] = useState<string | null>(null);

  // Mobile Add Raw Material Modal
  const [showAddRawMaterial, setShowAddRawMaterial] = useState(false);
  const [mRawName, setMRawName] = useState('');
  const [mRawUnit, setMRawUnit] = useState('kg');
  const [mRawSupplier, setMRawSupplier] = useState('');
  const [mRawStock, setMRawStock] = useState('15');
  const [mRawMin, setMRawMin] = useState('6');

  // Mobile Admin Staff Form
  const [showMobileStaffForm, setShowMobileStaffForm] = useState(false);
  const [mStaffName, setMStaffName] = useState('');
  const [mStaffRole, setMStaffRole] = useState<StaffRole>('Cake Decorator');
  const [mStaffPhone, setMStaffPhone] = useState('+91 98400 ');
  const [mStaffShift, setMStaffShift] = useState('09:00 AM – 06:00 PM');
  const [mStaffWork, setMStaffWork] = useState('');

  const metrics = useMemo(() => {
    const collected = payments.reduce((s, p) => s + p.paidAmount, 0);
    const pending = payments.reduce((s, p) => s + p.remainingBalance, 0);
    const posTotal = payments
      .filter((p) => p.orderType === 'POS Counter')
      .reduce((s, p) => s + p.paidAmount, 0);
    const lowStock = products.filter((p) => p.stockQty <= 4).length;
    return { collected, pending, posTotal, lowStock };
  }, [payments, products]);

  const series = SALES_SERIES_BY_RANGE['7d'];
  const maxVal = Math.max(
    ...series.map((d) => d.onlineSales + d.posSales + d.bulkAndGroupSales),
    1
  );

  // Filtered POS products + pagination
  const posProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [products, posSearch]);

  const posTotalPages = Math.max(1, Math.ceil(posProducts.length / 4));
  const pagedPosProducts = posProducts.slice((Math.min(posPage, posTotalPages) - 1) * 4, Math.min(posPage, posTotalPages) * 4);

  const catalogTotalPages = Math.max(1, Math.ceil(products.length / 4));
  const pagedCatalog = products.slice((Math.min(catalogPage, catalogTotalPages) - 1) * 4, Math.min(catalogPage, catalogTotalPages) * 4);

  const ordersTotalPages = Math.max(1, Math.ceil(orders.length / 3));
  const pagedOrders = orders.slice((Math.min(ordersPage, ordersTotalPages) - 1) * 3, Math.min(ordersPage, ordersTotalPages) * 3);

  const paymentsTotalPages = Math.max(1, Math.ceil(payments.length / 4));
  const pagedPayments = payments.slice((Math.min(paymentsPage, paymentsTotalPages) - 1) * 4, Math.min(paymentsPage, paymentsTotalPages) * 4);

  const addToMobilePosCart = (product: CatalogProduct) => {
    if (product.stockQty <= 0) return;
    setPosCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === product.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const posTotals = useMemo(() => {
    const subtotal = posCart.reduce(
      (s, line) => s + (line.product.weights[0]?.price ?? 0) * line.qty,
      0
    );
    const tax = Math.round(subtotal * 0.05);
    return { subtotal, tax, total: subtotal + tax };
  }, [posCart]);

  const finalizeMobilePosBill = () => {
    if (posCart.length === 0) return;
    const now = new Date();
    const idSuffix = Math.floor(95000 + Math.random() * 4999);
    const invNum = `POS-2026-${Math.floor(2400 + Math.random() * 599)}`;

    const payment: PaymentTransaction = {
      id: `PAY-${idSuffix}`,
      invoiceNumber: invNum,
      orderNumber: `POS-360-${Math.floor(8400 + Math.random() * 599)}`,
      customerId: `CUST-${Math.floor(6000 + Math.random() * 999)}`,
      customerName: posCustomer.trim() || 'Walk-in Customer',
      customerPhone: '+91 98400 12345',
      shopName: shopProfile.shopName,
      orderType: 'POS Counter',
      fulfillmentType: 'Counter Sale',
      paymentMethod: posMethod,
      gatewayRef: `${posMethod.toUpperCase().replace(/\s+/g, '')}/MOB/${idSuffix}`,
      dateTime:
        now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ', ' +
        now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      dateISO: now.toISOString().slice(0, 10),
      subtotal: posTotals.subtotal,
      discount: 0,
      deliveryCharge: 0,
      taxAmount: posTotals.tax,
      totalAmount: posTotals.total,
      paidAmount: posTotals.total,
      remainingBalance: 0,
      status: 'Fully Paid',
      notes: 'Quick POS Counter bill via Shopkeeper App.',
      items: posCart.map((line) => ({
        name: line.product.name,
        variant: line.product.weights[0]?.label ?? 'Standard',
        qty: line.qty,
        unitPrice: line.product.weights[0]?.price ?? 0,
        total: (line.product.weights[0]?.price ?? 0) * line.qty,
      })),
    };

    onCompletePosSale(
      payment,
      posCart.map((line) => ({ productId: line.product.id, qty: line.qty }))
    );
    setShowMobileBillPreview(false);
    setPosCart([]);
    setPosSuccess(`Bill ${invNum} (${formatINR(posTotals.total)}) created & stock synced!`);
    setTimeout(() => setPosSuccess(null), 3500);
  };

  const handleMobilePosSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    finalizeMobilePosBill();
  };

  const handleMobileAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const price = Math.max(50, Number(newPrice) || 500);
    const stock = Math.max(0, Number(newStock) || 0);

    const created: CatalogProduct = {
      id: `PRD-${Date.now().toString().slice(-4)}`,
      sku: `VC-MOB-${products.length + 1}`,
      barcode: `8901${products.length + 12}`,
      name: newName.trim(),
      category: newCat,
      shortDesc: `Freshly baked ${newFlavour || 'artisan'} special from ${shopProfile.shopName}.`,
      detailedDescription: `Prepared fresh daily with curated ingredients at ${shopProfile.shopName}.`,
      flavour: newFlavour.trim() || 'House Signature',
      ingredients: 'Dairy cream, organic sugar, artisanal cocoa & natural extracts.',
      servings: '8–10 servings',
      shelfLife: '3 days refrigerated',
      storageInstructions: 'Keep chilled below 5°C.',
      egglessAvailable: true,
      weights: [
        { label: '500 g', price },
        { label: '1 kg', price: Math.round(price * 1.85) },
      ],
      originalPrice: Math.round(price * 1.2),
      rating: 4.9,
      prepHours: 2,
      stockQty: stock,
      reservedQty: 0,
      availability: stock === 0 ? 'Out of Stock' : stock <= 4 ? 'Low Stock' : 'Available',
      imageUrl: newImage,
      tag: 'New Item',
    };
    onAddProduct(created);
    setShowAddProduct(false);
    setNewName('');
    setNewFlavour('');
    setNewImage(STUDIO_PRESET_IMAGES[0].url);
  };

  const handleMobileAddRawMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mRawName.trim() || !onAddRawMaterial) return;
    const todayLabel = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const created: RawMaterialItem = {
      id: `RAW-${Date.now().toString().slice(-4)}`,
      name: mRawName.trim(),
      unit: mRawUnit,
      currentStock: Math.max(0, Number(mRawStock) || 0),
      minThreshold: Math.max(1, Number(mRawMin) || 5),
      supplier: mRawSupplier.trim() || 'Wholesale Supplier',
      lastRestocked: todayLabel,
    };
    onAddRawMaterial(created);
    setShowAddRawMaterial(false);
    setMRawName('');
    setMRawSupplier('');
    setMRawStock('15');
    setMRawMin('6');
  };

  const handleMobileSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mStaffName.trim() || !onUpdateShopProfile) return;
    const member: StaffMember = {
      id: `STF-${Date.now().toString().slice(-3)}`,
      name: mStaffName.trim(),
      role: mStaffRole,
      phone: mStaffPhone.trim() || '+91 98400 00000',
      shift: mStaffShift.trim() || '09:00 AM – 06:00 PM',
      assignedWork: mStaffWork.trim() || `Handles ${mStaffRole.toLowerCase()} operations.`,
      status: 'Active',
    };
    onUpdateShopProfile({
      ...shopProfile,
      staffMembers: [...shopProfile.staffMembers, member],
    });
    setShowMobileStaffForm(false);
    setMStaffName('');
    setMStaffWork('');
  };

  const awaitingConfirmCount = useMemo(
    () => orders.filter((o) => o.status === 'Order Placed').length,
    [orders]
  );

  const trackedOrder = useMemo(
    () => (trackingOrderNum ? orders.find((o) => o.orderNumber === trackingOrderNum) ?? null : null),
    [orders, trackingOrderNum]
  );

  if (!isLoggedIn) {
    return (
      <DemoLoginScreen
        role="owner"
        shopName={shopProfile.shopName}
        compact
        defaultIdentifier={shopProfile.ownerEmail}
        defaultDisplayName={shopProfile.ownerName.split(' ')[0]}
        onLoginSuccess={() => onLoginChange?.(true)}
      />
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col relative">
      {/* Header */}
      <div className="shrink-0 px-4 py-3 bg-[var(--t-card)] border-b border-[var(--t-border)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] text-[var(--t-muted)]">Shop Partner · {shopProfile.shopId}</div>
          <div className="text-sm font-semibold text-[var(--t-text)] truncate max-w-[175px]">
            {shopProfile.shopName}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--t-subtle)] text-[var(--t-text)] cursor-pointer shrink-0"
          >
            <Store className="w-3.5 h-3.5 text-[var(--t-primary)]" />
            <span>Shop Info</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {tab === 'reports' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">Shop Reports</h2>
              <p className="text-[11px] text-[var(--t-muted)]">
                Live sales across Online, POS, Bulk & Group orders
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3">
                <div className="text-[11px] text-[var(--t-muted)]">Settled Revenue</div>
                <div className="mt-1 text-base font-mono font-semibold text-emerald-600">
                  {formatINR(metrics.collected)}
                </div>
              </div>
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3">
                <div className="text-[11px] text-[var(--t-muted)]">Pending Dues</div>
                <div className="mt-1 text-base font-mono font-semibold text-amber-600">
                  {formatINR(metrics.pending)}
                </div>
              </div>
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3">
                <div className="text-[11px] text-[var(--t-muted)]">POS Counter</div>
                <div className="mt-1 text-base font-mono font-semibold text-[var(--t-text)]">
                  {formatINR(metrics.posTotal)}
                </div>
              </div>
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3">
                <div className="text-[11px] text-[var(--t-muted)]">Low Stock Alerts</div>
                <div className="mt-1 text-base font-mono font-semibold text-amber-600">
                  {metrics.lowStock} items
                </div>
              </div>
            </div>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--t-text)]">
                <span>7-Day Channel Trend</span>
                <span className="text-[10px] font-normal text-[var(--t-muted)]">
                  Online · POS · Bulk
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 items-end h-28 border-b border-[var(--t-border)] pb-2">
                {series.map((pt) => {
                  const total = pt.onlineSales + pt.posSales + pt.bulkAndGroupSales;
                  const h = Math.max((total / maxVal) * 100, 6);
                  return (
                    <div key={pt.label} className="flex flex-col items-center justify-end h-full">
                      <span className="text-[9px] font-mono text-[var(--t-muted)] mb-1">
                        {formatCompactINR(total).replace('₹', '')}
                      </span>
                      <div
                        style={{ height: `${h}%`, backgroundColor: 'var(--t-chart-1)' }}
                        className="w-full max-w-[24px] rounded-t"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[9px] text-[var(--t-muted)]">
                {series.map((pt) => (
                  <span key={pt.label} className="truncate">
                    {pt.label.replace('Dec ', 'D')}
                  </span>
                ))}
              </div>
            </div>

            {/* Quick shortcuts */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTab('pos')}
                className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
              >
                Open POS Billing
              </button>
              <button
                type="button"
                onClick={() => {
                  setCatalogMode('inventory');
                  setTab('catalog');
                }}
                className="py-2.5 px-3 rounded-xl text-xs font-semibold border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)] cursor-pointer"
              >
                Check Inventory
              </button>
            </div>
          </div>
        )}

        {/* POS Billing Tab inside Shopkeeper App */}
        {tab === 'pos' && (
          <div className="space-y-3.5">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">POS Billing Counter</h2>
              <p className="text-[11px] text-[var(--t-muted)]">
                Tap products or search barcode (890101–890120)
              </p>
            </div>

            {posSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-[11px] font-medium text-emerald-900">
                {posSuccess}
              </div>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--t-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={posSearch}
                onChange={(e) => {
                  setPosSearch(e.target.value);
                  setPosPage(1);
                }}
                placeholder="Search item or barcode..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[var(--t-card)] border border-[var(--t-border)] text-[var(--t-text)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {pagedPosProducts.map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  disabled={prod.stockQty <= 0}
                  onClick={() => addToMobilePosCart(prod)}
                  className="text-left bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden cursor-pointer disabled:opacity-45"
                >
                  <div className="h-20 bg-[var(--t-subtle)] overflow-hidden">
                    <SmartImage
                      src={prod.imageUrl}
                      alt={prod.name}
                      fallbackType="product"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-2 space-y-0.5">
                    <div className="text-[11px] font-semibold text-[var(--t-text)] line-clamp-1">
                      {prod.name}
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-[var(--t-text)] font-semibold">
                        {formatINR(prod.weights[0]?.price ?? 0)}
                      </span>
                      <span className="text-[var(--t-muted)]">Qty {prod.stockQty}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <PaginationBar
              compact
              page={Math.min(posPage, posTotalPages)}
              totalPages={posTotalPages}
              onPageChange={setPosPage}
            />

            {/* POS Cart & Submit */}
            {posCart.length > 0 && (
              <form
                onSubmit={handleMobilePosSubmit}
                className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-[var(--t-text)]">
                  <span>Counter Bill ({posCart.length} items)</span>
                  <span className="font-mono">{formatINR(posTotals.total)} incl. GST</span>
                </div>

                {posCart.map((line) => (
                  <div key={line.product.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate text-[var(--t-text)] flex-1">{line.product.name}</span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPosCart((prev) =>
                            prev
                              .map((c) =>
                                c.product.id === line.product.id ? { ...c, qty: c.qty - 1 } : c
                              )
                              .filter((c) => c.qty > 0)
                          )
                        }
                        className="p-1 rounded border border-[var(--t-border)] cursor-pointer"
                      >
                        <Minus className="w-2.5 h-2.5" />
                      </button>
                      <span className="font-mono font-semibold">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => addToMobilePosCart(line.product)}
                        className="p-1 rounded border border-[var(--t-border)] cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={posCustomer}
                    onChange={(e) => setPosCustomer(e.target.value)}
                    placeholder="Customer name"
                    className="px-2.5 py-1.5 text-[11px] rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                  />
                  <select
                    value={posMethod}
                    onChange={(e) => setPosMethod(e.target.value as PaymentMethod)}
                    className="px-2 py-1.5 text-[11px] rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="POS Cash">POS Cash</option>
                    <option value="Debit Card">Card</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMobileBillPreview(true)}
                    className="py-2 rounded-lg text-xs font-semibold border border-[var(--t-primary)] text-[var(--t-primary)] bg-[var(--t-primary-soft)] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Bill</span>
                  </button>
                  <button
                    type="submit"
                    className="py-2 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                  >
                    Bill · {formatINR(posTotals.total)}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Products + Add Product + Inventory Management Tab */}
        {tab === 'catalog' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--t-text)]">
                {catalogMode === 'raw' ? 'Raw Materials' : 'Catalog & Stock'}
              </h2>
              {catalogMode === 'raw' && onAddRawMaterial ? (
                <button
                  type="button"
                  onClick={() => setShowAddRawMaterial(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Raw Material</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAddProduct(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Product</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--t-subtle)] rounded-lg border border-[var(--t-border)] text-[11px]">
              {(
                [
                  { id: 'products', label: 'Products' },
                  { id: 'inventory', label: 'Stock In/Out' },
                  { id: 'raw', label: 'Raw Mat.' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCatalogMode(m.id)}
                  className={`py-1.5 rounded font-medium cursor-pointer ${
                    catalogMode === m.id
                      ? 'bg-[var(--t-card)] text-[var(--t-text)] shadow-xs'
                      : 'text-[var(--t-text-secondary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {catalogMode === 'raw' ? (
              <div className="space-y-2.5">
                {rawMaterials.map((mat) => (
                  <div
                    key={mat.id}
                    className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--t-text)] truncate">
                          {mat.name}
                        </div>
                        <div className="text-[10px] text-[var(--t-muted)] truncate">
                          Supplier: {mat.supplier}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-mono shrink-0 ${
                          mat.currentStock <= mat.minThreshold
                            ? 'text-rose-600 font-semibold'
                            : 'text-emerald-600'
                        }`}
                      >
                        {mat.currentStock} {mat.unit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--t-border)]">
                      <span className="text-[10px] font-mono text-[var(--t-muted)]">
                        Min {mat.minThreshold} {mat.unit}
                      </span>
                      <div className="inline-flex items-center gap-1">
                        {onAdjustRawMaterialStock && (
                          <>
                            <button
                              type="button"
                              onClick={() => onAdjustRawMaterialStock(mat.id, -1)}
                              className="px-2 py-1 rounded border border-[var(--t-border)] text-[11px] text-[var(--t-text)] cursor-pointer"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustRawMaterialStock(mat.id, 1)}
                              className="px-2 py-1 rounded border border-[var(--t-border)] text-[11px] text-[var(--t-text)] cursor-pointer"
                            >
                              +1
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onRestockRawMaterial(mat.id, 10)}
                          className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] shrink-0 cursor-pointer"
                        >
                          +10 {mat.unit}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  {pagedCatalog.map((prod) => (
                    <div
                      key={prod.id}
                      className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 flex items-center gap-3"
                    >
                      <SmartImage
                        src={prod.imageUrl}
                        alt={prod.name}
                        fallbackType="product"
                        className="w-14 h-14 rounded-lg object-cover border border-[var(--t-border)] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-[var(--t-text)] truncate">
                          {prod.name}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--t-muted)]">
                          {prod.sku} · {formatINR(prod.weights[0]?.price ?? 0)}
                        </div>
                        <div className="text-[11px] font-mono mt-1 flex items-center justify-between">
                          <span
                            className={
                              prod.stockQty <= 4
                                ? 'text-amber-600 font-semibold'
                                : 'text-emerald-600'
                            }
                          >
                            Stock: {prod.stockQty}
                          </span>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onAdjustProductStock(prod.id, -1)}
                              className="px-2 py-0.5 rounded border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustProductStock(prod.id, 1)}
                              className="px-2 py-0.5 rounded border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustProductStock(prod.id, 5)}
                              className="px-2 py-0.5 rounded bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                            >
                              +5
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <PaginationBar
                  compact
                  page={Math.min(catalogPage, catalogTotalPages)}
                  totalPages={catalogTotalPages}
                  onPageChange={setCatalogPage}
                />
              </>
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">Order Queue</h2>
              <p className="text-[11px] text-[var(--t-muted)]">
                Accept new orders, initiate baking & dispatch live delivery
              </p>
            </div>

            {awaitingConfirmCount > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-[11px] font-medium text-amber-900">
                {awaitingConfirmCount} new order waiting for confirmation!
              </div>
            )}

            {pagedOrders.map((ord) => {
              const action = getMobileOrderAction(ord);
              const isAwaiting = ord.status === 'Order Placed';
              return (
                <div
                  key={ord.orderNumber}
                  className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[var(--t-text)]">
                      {ord.orderNumber}
                    </span>
                    <span
                      className={`font-semibold ${
                        isAwaiting
                          ? 'text-amber-600'
                          : ord.status === 'Cancelled'
                            ? 'text-rose-600'
                            : 'text-[var(--t-primary)]'
                      }`}
                    >
                      {isAwaiting ? 'Waiting Confirm' : ord.status}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[var(--t-text)]">{ord.itemSummary}</div>
                  <div className="text-[11px] text-[var(--t-muted)]">
                    {ord.customerName} · {ord.fulfillmentType} · {formatINR(ord.totalAmount)}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--t-border)] pt-2">
                    {ord.fulfillmentType !== 'Counter Sale' && (
                      <button
                        type="button"
                        onClick={() => setTrackingOrderNum(ord.orderNumber)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-[var(--t-primary-soft)] text-[var(--t-primary)] cursor-pointer"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>{ord.fulfillmentType === 'Store Pickup' ? 'Pickup' : 'Track'}</span>
                      </button>
                    )}

                    <div className="ml-auto flex items-center gap-1.5">
                      {isAwaiting && onRejectOrder && (
                        <button
                          type="button"
                          onClick={() => onRejectOrder(ord.orderNumber, 'Slot unavailable')}
                          style={{
                            backgroundColor: 'var(--t-danger-bg)',
                            borderColor: 'var(--t-danger-border)',
                            color: 'var(--t-danger-text)',
                          }}
                          className="px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer"
                        >
                          Decline
                        </button>
                      )}
                      {action ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (action.next === 'Delivered') {
                              setTrackingOrderNum(ord.orderNumber);
                            } else {
                              onAdvanceOrderStatus(ord.orderNumber, action.next);
                            }
                          }}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                        >
                          {action.next === 'Delivered' ? 'Verify OTP & Deliver' : action.label}
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-medium">
                          {ord.status}
                        </span>
                      )}
                    </div>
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

        {tab === 'payments' && (
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">Payment Ledger</h2>
              <p className="text-[11px] text-[var(--t-muted)]">
                Online gateways, POS counter & balance collections
              </p>
            </div>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 space-y-1 text-[11px]">
              <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>CakePay 360 · Razorpay Live</span>
              </div>
              <div className="font-mono text-[10px] text-[var(--t-muted)]">
                UPI: velvetcrumb@okicici · Cards · NetBanking · COD
              </div>
            </div>

            {pagedPayments.map((pay) => (
              <div
                key={pay.id}
                className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-1.5"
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
                <div className="text-xs text-[var(--t-text)] truncate">{pay.customerName}</div>
                <div className="text-[11px] text-[var(--t-muted)]">
                  {pay.paymentMethod} · {pay.dateTime}
                </div>
                <div className="flex items-center justify-between border-t border-[var(--t-border)] pt-2 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-[var(--t-text)]">
                      {formatINR(pay.paidAmount)}
                    </span>
                    {pay.remainingBalance > 0 && (
                      <span className="font-mono text-amber-600 ml-2">
                        Due {formatINR(pay.remainingBalance)}
                      </span>
                    )}
                  </div>
                  {pay.remainingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => onSettleBalance(pay.id, pay.remainingBalance, 'POS Cash')}
                      className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                    >
                      Collect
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

        {tab === 'profile' && (
          <div className="space-y-4">
            <div className="relative h-28 rounded-xl overflow-hidden border border-[var(--t-border)]">
              <SmartImage
                src={shopProfile.bannerUrl}
                alt={shopProfile.shopName}
                fallbackType="banner"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-2.5 left-3 right-3 text-white">
                <div className="text-[10px] text-slate-200 font-mono">
                  GSTIN {shopProfile.gstin}
                </div>
                <div className="text-sm font-semibold">{shopProfile.shopName}</div>
              </div>
            </div>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 flex items-center gap-3">
              <SmartImage
                src={shopProfile.ownerAvatarUrl}
                alt={shopProfile.ownerName}
                fallbackType="avatar"
                className="w-12 h-12 rounded-xl object-cover border border-[var(--t-border)] shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--t-text)] truncate">
                  {shopProfile.ownerName}
                </div>
                <div className="text-[11px] text-[var(--t-muted)] truncate">
                  {shopProfile.ownerRole}
                </div>
                <div className="text-[11px] font-mono text-[var(--t-muted)] truncate">
                  {shopProfile.ownerPhone}
                </div>
              </div>
            </div>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--t-text)]">Admin Controls</span>
                {onUpdateShopProfile && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShopProfile({
                          ...shopProfile,
                          acceptingOrders: !shopProfile.acceptingOrders,
                        })
                      }
                      style={
                        shopProfile.acceptingOrders
                          ? {
                              backgroundColor: 'var(--t-success-bg)',
                              borderColor: 'var(--t-success-border)',
                              color: 'var(--t-success-text)',
                            }
                          : {
                              backgroundColor: 'var(--t-warning-bg)',
                              borderColor: 'var(--t-warning-border)',
                              color: 'var(--t-warning-text)',
                            }
                      }
                      className="px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer"
                    >
                      {shopProfile.acceptingOrders ? 'Orders Open' : 'Orders Paused'}
                    </button>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--t-muted)]">Pre-Booking Advance</span>
                <span className="font-mono text-[var(--t-text)]">
                  {shopProfile.advanceBookingPercent}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--t-muted)]">Bulk Advance</span>
                <span className="font-mono text-[var(--t-text)]">
                  {shopProfile.bulkAdvancePercent}%
                </span>
              </div>
              <div className="pt-1 text-[11px] text-[var(--t-muted)]">
                PINs: <span className="font-mono">{shopProfile.serviceablePins.join(', ')}</span>
              </div>
            </div>

            {/* Admin Staff Management & Work Allocation inside Mobile App */}
            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--t-text)]">
                  <Users className="w-3.5 h-3.5 text-[var(--t-primary)]" />
                  <span>Staff & Work ({shopProfile.staffMembers.length})</span>
                </span>
                {onUpdateShopProfile && (
                  <button
                    type="button"
                    onClick={() => setShowMobileStaffForm((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--t-primary)] text-[var(--t-primary-text)] text-[10px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Staff</span>
                  </button>
                )}
              </div>

              {showMobileStaffForm && onUpdateShopProfile && (
                <form
                  onSubmit={handleMobileSaveStaff}
                  className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg p-2.5 space-y-2 text-[11px]"
                >
                  <input
                    type="text"
                    required
                    value={mStaffName}
                    onChange={(e) => setMStaffName(e.target.value)}
                    placeholder="Staff Name *"
                    className="w-full px-2.5 py-1.5 rounded border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={mStaffRole}
                      onChange={(e) => setMStaffRole(e.target.value as StaffRole)}
                      className="px-2 py-1.5 rounded border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                    >
                      <option value="Head Pastry Chef">Head Pastry Chef</option>
                      <option value="Cake Decorator">Cake Decorator</option>
                      <option value="POS Cashier">POS Cashier</option>
                      <option value="Shop Manager">Shop Manager</option>
                      <option value="Shop Staff">Shop Staff</option>
                      <option value="Delivery Person">Delivery Person</option>
                    </select>
                    <input
                      type="text"
                      value={mStaffPhone}
                      onChange={(e) => setMStaffPhone(e.target.value)}
                      placeholder="Phone"
                      className="px-2 py-1.5 font-mono rounded border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                    />
                  </div>
                  <input
                    type="text"
                    value={mStaffShift}
                    onChange={(e) => setMStaffShift(e.target.value)}
                    placeholder="Shift (e.g. 09:00 AM – 06:00 PM)"
                    className="w-full px-2.5 py-1.5 font-mono rounded border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                  />
                  <input
                    type="text"
                    required
                    value={mStaffWork}
                    onChange={(e) => setMStaffWork(e.target.value)}
                    placeholder="Assigned Work (e.g. Cake icing & packing) *"
                    className="w-full px-2.5 py-1.5 rounded border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowMobileStaffForm(false)}
                      className="px-2.5 py-1 rounded border border-[var(--t-border)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded bg-[var(--t-primary)] text-[var(--t-primary-text)] font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {shopProfile.staffMembers.map((staff) => (
                  <div
                    key={staff.id}
                    className="border border-[var(--t-border)] bg-[var(--t-bg)] rounded-lg p-2.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--t-text)] truncate">{staff.name}</div>
                        <div className="text-[10px] text-[var(--t-primary)] font-medium">
                          {staff.role} · <span className="font-mono text-[var(--t-muted)]">{staff.phone}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!onUpdateShopProfile}
                        onClick={() =>
                          onUpdateShopProfile?.({
                            ...shopProfile,
                            staffMembers: shopProfile.staffMembers.map((s) =>
                              s.id === staff.id
                                ? {
                                    ...s,
                                    status: s.status === 'Active' ? 'On Leave' : 'Active',
                                  }
                                : s
                            ),
                          })
                        }
                        style={
                          staff.status === 'Active'
                            ? {
                                backgroundColor: 'var(--t-success-bg)',
                                borderColor: 'var(--t-success-border)',
                                color: 'var(--t-success-text)',
                              }
                            : {
                                backgroundColor: 'var(--t-warning-bg)',
                                borderColor: 'var(--t-warning-border)',
                                color: 'var(--t-warning-text)',
                              }
                        }
                        className="px-1.5 py-0.5 rounded text-[10px] font-semibold border shrink-0 cursor-pointer"
                      >
                        {staff.status}
                      </button>
                    </div>

                    {staff.shift && (
                      <div className="text-[10px] font-mono text-[var(--t-muted)]">
                        Shift: {staff.shift}
                      </div>
                    )}

                    <div className="text-[11px] text-[var(--t-text-secondary)] flex items-start gap-1">
                      <Briefcase className="w-3 h-3 shrink-0 mt-0.5 text-[var(--t-muted)]" />
                      <span>{staff.assignedWork || 'General counter & bakery work.'}</span>
                    </div>

                    {onUpdateShopProfile && shopProfile.staffMembers.length > 1 && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateShopProfile({
                              ...shopProfile,
                              staffMembers: shopProfile.staffMembers.filter(
                                (s) => s.id !== staff.id
                              ),
                            })
                          }
                          className="inline-flex items-center gap-1 text-[10px] text-[var(--t-muted)] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Product Sheet inside Shopkeeper Phone */}
      {showAddProduct && (
        <div className="absolute inset-0 z-30 bg-black/50 flex items-end">
          <form
            onSubmit={handleMobileAddProduct}
            className="w-full max-h-[88%] overflow-y-auto bg-[var(--t-card)] border-t border-[var(--t-border)] rounded-t-2xl p-4 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--t-text)]">Add Product</span>
              <button
                type="button"
                onClick={() => setShowAddProduct(false)}
                className="p-1 text-[var(--t-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Product Name (e.g. Pistachio Rose Cake)"
              className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as CatalogProduct['category'])}
                className="px-2.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              >
                <option value="Cakes">Cakes</option>
                <option value="Bakery Items">Bakery Items</option>
                <option value="Party Supplies">Party Supplies</option>
                <option value="Chocolates & Sweets">Chocolates & Sweets</option>
                <option value="Party Combos">Party Combos</option>
              </select>
              <input
                type="text"
                value={newFlavour}
                onChange={(e) => setNewFlavour(e.target.value)}
                placeholder="Flavour"
                className="px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={50}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Price (INR)"
                className="px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
              <input
                type="number"
                min={0}
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                placeholder="Stock Qty"
                className="px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
            </div>

            <ImageUploadField compact value={newImage} onChange={setNewImage} />

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
            >
              Publish Product
            </button>
          </form>
        </div>
      )}

      {/* Add Raw Material Sheet inside Shopkeeper Phone */}
      {showAddRawMaterial && onAddRawMaterial && (
        <div className="absolute inset-0 z-30 bg-black/50 flex items-end">
          <form
            onSubmit={handleMobileAddRawMaterial}
            className="w-full max-h-[88%] overflow-y-auto bg-[var(--t-card)] border-t border-[var(--t-border)] rounded-t-2xl p-4 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--t-text)]">Add Raw Material</span>
              <button
                type="button"
                onClick={() => setShowAddRawMaterial(false)}
                className="p-1 text-[var(--t-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              required
              value={mRawName}
              onChange={(e) => setMRawName(e.target.value)}
              placeholder="Raw Material Name (e.g. Almond Flour) *"
              className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={mRawSupplier}
                onChange={(e) => setMRawSupplier(e.target.value)}
                placeholder="Supplier Name *"
                className="px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
              <select
                value={mRawUnit}
                onChange={(e) => setMRawUnit(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              >
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="L">L</option>
                <option value="ml">ml</option>
                <option value="pcs">pcs</option>
                <option value="packs">packs</option>
                <option value="boxes">boxes</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                required
                value={mRawStock}
                onChange={(e) => setMRawStock(e.target.value)}
                placeholder="Purchased Qty"
                className="px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
              <input
                type="number"
                min={1}
                required
                value={mRawMin}
                onChange={(e) => setMRawMin(e.target.value)}
                placeholder="Min Threshold"
                className="px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
            >
              Save Raw Material
            </button>
          </form>
        </div>
      )}

      {/* Contained Mobile POS Receipt Preview Sheet */}
      {showMobileBillPreview && posCart.length > 0 && (
        <div
          className="absolute inset-0 z-30 bg-black/55 flex items-center justify-center p-3.5"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile POS Bill Preview"
        >
          <div className="w-full max-h-[90%] overflow-y-auto bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--t-border)] pb-2">
              <span className="font-semibold text-[var(--t-text)]">GST Bill Preview</span>
              <button
                type="button"
                onClick={() => setShowMobileBillPreview(false)}
                className="p-1 text-[var(--t-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center border-b border-dashed border-[var(--t-border)] pb-2 space-y-0.5">
              <div className="font-bold text-[var(--t-text)]">{shopProfile.shopName}</div>
              <div className="text-[10px] font-mono text-[var(--t-muted)]">
                GSTIN {shopProfile.gstin} · {posMethod}
              </div>
              <div className="text-[10px] text-[var(--t-muted)]">
                Customer: {posCustomer.trim() || 'Walk-in Customer'}
              </div>
            </div>

            <div className="space-y-1.5 text-[11px]">
              {posCart.map((line) => {
                const rate = line.product.weights[0]?.price ?? 0;
                return (
                  <div key={line.product.id} className="flex justify-between gap-2">
                    <span className="truncate text-[var(--t-text)]">
                      {line.product.name} × {line.qty}
                    </span>
                    <span className="font-mono font-semibold text-[var(--t-text)] shrink-0">
                      {formatINR(rate * line.qty)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg p-2.5 space-y-1 text-[11px]">
              <div className="flex justify-between text-[var(--t-muted)]">
                <span>Subtotal</span>
                <span className="font-mono">{formatINR(posTotals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[var(--t-muted)]">
                <span>GST (5%)</span>
                <span className="font-mono">{formatINR(posTotals.tax)}</span>
              </div>
              <div className="flex justify-between font-bold text-xs text-[var(--t-text)] border-t border-[var(--t-border)] pt-1">
                <span>Payable Total</span>
                <span className="font-mono">{formatINR(posTotals.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShowMobileBillPreview(false)}
                className="py-2 rounded-lg border border-[var(--t-border)] text-[var(--t-text)] font-medium cursor-pointer"
              >
                Back & Edit
              </button>
              <button
                type="button"
                onClick={finalizeMobilePosBill}
                className="py-2 rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Printer className="w-3 h-3" />
                <span>Confirm Bill</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom 5-Tab Navigation */}
      <nav
        className="shrink-0 h-15 px-1 bg-[var(--t-card)] border-t border-[var(--t-border)] grid grid-cols-5 items-center"
        aria-label="Shop mobile navigation"
      >
        {(
          [
            { id: 'reports', label: 'Reports', icon: BarChart2 },
            { id: 'pos', label: 'POS', icon: Calculator },
            { id: 'catalog', label: 'Stock', icon: Boxes },
            { id: 'orders', label: 'Orders', icon: ClipboardList },
            { id: 'payments', label: 'Payments', icon: CreditCard },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[var(--t-primary)]' : 'text-[var(--t-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={active ? 2.25 : 1.75} />
              <span>
                {item.label}
                {item.id === 'orders' && awaitingConfirmCount > 0 ? ` (${awaitingConfirmCount})` : ''}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Contained Live Order Tracking & Shop Confirmation Modal */}
      <LiveOrderTrackingModal
        order={trackedOrder}
        shopProfile={shopProfile}
        perspective="owner"
        contained
        onClose={() => setTrackingOrderNum(null)}
        onAdvanceStatus={onAdvanceOrderStatus}
        onRejectOrder={onRejectOrder}
      />
    </div>
  );
}
