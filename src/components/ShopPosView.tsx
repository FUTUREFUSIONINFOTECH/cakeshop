import { useMemo, useState } from 'react';
import {
  Barcode,
  CheckCircle2,
  Eye,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  CatalogProduct,
  PaymentMethod,
  PaymentTransaction,
  ShopOwnerProfile,
} from '../types/cakeshop';
import { formatINR } from '../utils/formatters';
import { SmartImage } from './SmartImage';
import { PaginationBar } from './PaginationBar';

interface ShopPosViewProps {
  products: CatalogProduct[];
  shopProfile: ShopOwnerProfile;
  contained?: boolean;
  onCompletePosSale: (
    payment: PaymentTransaction,
    soldItems: { productId: string; qty: number }[]
  ) => void;
}

interface PosCartLine {
  product: CatalogProduct;
  weightIdx: number;
  qty: number;
}

const POS_CATEGORIES = [
  'All',
  'Cakes',
  'Bakery Items',
  'Party Supplies',
  'Chocolates & Sweets',
  'Party Combos',
];

export function ShopPosView({
  products,
  shopProfile,
  contained = false,
  onCompletePosSale,
}: ShopPosViewProps) {
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [cart, setCart] = useState<PosCartLine[]>([
    { product: products[0], weightIdx: 0, qty: 1 },
  ].filter((c) => Boolean(c.product)));

  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('+91 98400 11223');
  const [discountAmt, setDiscountAmt] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [cashTendered, setCashTendered] = useState('');
  const [lastReceipt, setLastReceipt] = useState<PaymentTransaction | null>(null);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [showPreviewBill, setShowPreviewBill] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.flavour.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, category, search]);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  const addProductToCart = (product: CatalogProduct, weightIdx = 0) => {
    if (product.stockQty <= 0) {
      setScanNote(`${product.name} is currently out of stock.`);
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex(
        (line) => line.product.id === product.id && line.weightIdx === weightIdx
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { product, weightIdx, qty: 1 }];
    });
    setScanNote(null);
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;
    const match = products.find(
      (p) => p.barcode.toLowerCase() === code || p.sku.toLowerCase() === code
    );
    if (match) {
      addProductToCart(match, 0);
      setScanNote(`Scanned & added ${match.name} (${match.barcode})`);
      setBarcodeInput('');
    } else {
      setScanNote(`No product found for barcode / SKU "${barcodeInput}"`);
    }
  };

  const updateLineQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((line, i) => (i === idx ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  };

  const updateLineWeight = (idx: number, weightIdx: number) => {
    setCart((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, weightIdx } : line))
    );
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, line) => {
      const variant = line.product.weights[line.weightIdx] ?? line.product.weights[0];
      return sum + (variant?.price ?? 0) * line.qty;
    }, 0);
    const discount = Math.min(subtotal, Math.max(0, Number(discountAmt) || 0));
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * 0.05);
    const grandTotal = taxable + tax;
    const cash = Number(cashTendered) || 0;
    const changeDue = paymentMethod === 'POS Cash' && cash > grandTotal ? cash - grandTotal : 0;
    return { subtotal, discount, tax, grandTotal, changeDue };
  }, [cart, discountAmt, cashTendered, paymentMethod]);

  const finalizePosBill = () => {
    if (cart.length === 0) return;

    const now = new Date();
    const idSuffix = Math.floor(94000 + Math.random() * 5999);
    const payment: PaymentTransaction = {
      id: `PAY-${idSuffix}`,
      invoiceNumber: `POS-2026-${Math.floor(2200 + Math.random() * 799)}`,
      orderNumber: `POS-360-${Math.floor(8200 + Math.random() * 799)}`,
      customerId: `CUST-${Math.floor(5000 + Math.random() * 999)}`,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim() || '+91 98400 00000',
      shopName: shopProfile.shopName,
      orderType: 'POS Counter',
      fulfillmentType: 'Counter Sale',
      paymentMethod,
      gatewayRef: `${paymentMethod.toUpperCase().replace(/\s+/g, '')}/POS/${idSuffix}`,
      dateTime:
        now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ', ' +
        now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      dateISO: now.toISOString().slice(0, 10),
      subtotal: totals.subtotal,
      discount: totals.discount,
      deliveryCharge: 0,
      taxAmount: totals.tax,
      totalAmount: totals.grandTotal,
      paidAmount: totals.grandTotal,
      remainingBalance: 0,
      status: 'Fully Paid',
      notes: 'POS Counter checkout with live inventory deduction.',
      items: cart.map((line) => {
        const w = line.product.weights[line.weightIdx] ?? line.product.weights[0];
        return {
          name: line.product.name,
          variant: w.label,
          qty: line.qty,
          unitPrice: w.price,
          total: w.price * line.qty,
        };
      }),
    };

    const soldItems = cart.map((line) => ({
      productId: line.product.id,
      qty: line.qty,
    }));

    onCompletePosSale(payment, soldItems);
    setLastReceipt(payment);
    setShowPreviewBill(false);
    setCart([]);
    setDiscountAmt('0');
    setCashTendered('');
  };

  const handleGenerateBill = (e: React.FormEvent) => {
    e.preventDefault();
    finalizePosBill();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--t-border)] pb-5">
        <div>
          <p className="text-xs font-medium text-[var(--t-muted)]">
            Counter Register · Live Barcode Lookup · Instant GST Bill & Stock Sync
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--t-text)]">
            POS Billing Counter
          </h1>
        </div>
        <div className="text-xs font-mono text-[var(--t-muted)]">
          GSTIN {shopProfile.gstin} · GST 5%
        </div>
      </div>

      {lastReceipt && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-950">
              <div className="font-semibold">
                Bill Generated: {lastReceipt.invoiceNumber} · {formatINR(lastReceipt.totalAmount)}
              </div>
              <div className="text-emerald-800">
                Payment Ledger, Order History & Inventory Stock updated automatically.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-emerald-300 text-emerald-900 rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Bill</span>
            </button>
            <button
              type="button"
              onClick={() => setLastReceipt(null)}
              className="px-2.5 py-1.5 text-xs font-medium text-emerald-900 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Product Picker */}
        <div className="xl:col-span-7 space-y-4">
          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--t-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search cake, SKU or flavour..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Barcode className="w-3.5 h-3.5 text-[var(--t-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Barcode e.g. 890101"
                    className="w-full pl-8 pr-3 py-2 text-xs font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-2 text-xs font-medium rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] shrink-0 cursor-pointer"
                >
                  Scan
                </button>
              </form>
            </div>

            {scanNote && (
              <div className="text-xs text-[var(--t-primary)] font-medium">{scanNote}</div>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {POS_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat
                      ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                      : 'bg-[var(--t-subtle)] text-[var(--t-text-secondary)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {pagedProducts.map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => addProductToCart(prod, 0)}
                disabled={prod.stockQty <= 0}
                className="text-left bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden hover:border-[var(--t-primary)] transition-colors flex flex-col justify-between cursor-pointer disabled:opacity-50"
              >
                <div>
                  <div className="aspect-[4/3] bg-[var(--t-subtle)] overflow-hidden">
                    <SmartImage
                      src={prod.imageUrl}
                      alt={prod.name}
                      fallbackType="product"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--t-muted)]">
                      <span>{prod.barcode}</span>
                      <span
                        className={
                          prod.stockQty <= 4 ? 'text-amber-600 font-semibold' : 'text-emerald-600'
                        }
                      >
                        Stock {prod.stockQty}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[var(--t-text)] line-clamp-2">
                      {prod.name}
                    </div>
                  </div>
                </div>
                <div className="px-3 pb-3 pt-1 flex items-center justify-between text-xs border-t border-[var(--t-border)]">
                  <span className="font-mono font-semibold text-[var(--t-text)]">
                    {formatINR(prod.weights[0]?.price ?? 0)}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--t-primary)]">+ Add</span>
                </div>
              </button>
            ))}
          </div>

          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredProducts.length}
            onPageChange={setPage}
          />
        </div>

        {/* Right: Current POS Bill */}
        <form
          onSubmit={handleGenerateBill}
          className="xl:col-span-5 bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--t-border)] pb-3">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--t-text)]">
              <ShoppingCart className="w-4 h-4 text-[var(--t-primary)]" />
              <span>Active Counter Bill ({cart.length})</span>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs text-[var(--t-muted)] hover:text-rose-600 cursor-pointer"
              >
                Clear Bill
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-[var(--t-muted)] mb-1">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--t-muted)] mb-1">Mobile</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] font-mono"
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--t-border)] max-h-64 overflow-y-auto border border-[var(--t-border)] rounded-lg">
            {cart.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--t-muted)]">
                Tap products or scan barcode to add items to the counter bill.
              </div>
            ) : (
              cart.map((line, idx) => {
                const variant = line.product.weights[line.weightIdx] ?? line.product.weights[0];
                return (
                  <div
                    key={`${line.product.id}-${line.weightIdx}-${idx}`}
                    className="p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SmartImage
                          src={line.product.imageUrl}
                          alt={line.product.name}
                          fallbackType="product"
                          className="w-9 h-9 rounded-md object-cover shrink-0 border border-[var(--t-border)]"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--t-text)] truncate">
                            {line.product.name}
                          </div>
                          <select
                            value={line.weightIdx}
                            onChange={(e) => updateLineWeight(idx, Number(e.target.value))}
                            className="mt-1 px-1.5 py-0.5 text-[11px] rounded border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                          >
                            {line.product.weights.map((w, wIdx) => (
                              <option key={w.label} value={wIdx}>
                                {w.label} · {formatINR(w.price)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateLineQty(idx, -line.qty)}
                        className="p-1 text-[var(--t-muted)] hover:text-rose-600 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center gap-1.5 border border-[var(--t-border)] rounded-md px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateLineQty(idx, -1)}
                          className="p-0.5 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono font-semibold px-1.5">{line.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateLineQty(idx, 1)}
                          className="p-0.5 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono font-semibold text-[var(--t-text)]">
                        {formatINR((variant?.price ?? 0) * line.qty)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Discount & Payment Mode */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-[var(--t-muted)] mb-1">Discount (INR)</label>
              <input
                type="number"
                min={0}
                value={discountAmt}
                onChange={(e) => setDiscountAmt(e.target.value)}
                className="w-full px-2.5 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--t-muted)] mb-1">Payment Mode</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              >
                <option value="UPI">UPI</option>
                <option value="POS Cash">POS Cash</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Split Payment">Split Payment</option>
              </select>
            </div>
          </div>

          {paymentMethod === 'POS Cash' && (
            <div className="grid grid-cols-2 gap-2.5 text-xs bg-[var(--t-subtle)] p-3 rounded-lg">
              <div>
                <label className="block text-[11px] text-[var(--t-muted)] mb-1">Cash Tendered</label>
                <input
                  type="number"
                  min={0}
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder={String(totals.grandTotal)}
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                />
              </div>
              <div>
                <div className="text-[11px] text-[var(--t-muted)] mb-1">Change Return</div>
                <div className="font-mono text-sm font-semibold text-emerald-600 pt-1">
                  {formatINR(totals.changeDue)}
                </div>
              </div>
            </div>
          )}

          {/* Totals Summary */}
          <div className="border-t border-[var(--t-border)] pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-[var(--t-text-secondary)]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(totals.subtotal)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount</span>
                <span className="font-mono tabular-nums">− {formatINR(totals.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--t-text-secondary)]">
              <span>GST (5%)</span>
              <span className="font-mono tabular-nums">{formatINR(totals.tax)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[var(--t-text)] pt-1 border-t border-[var(--t-border)]">
              <span>Grand Total</span>
              <span className="font-mono tabular-nums">{formatINR(totals.grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setShowPreviewBill(true)}
              className="py-2.5 px-3 rounded-lg text-xs font-semibold border border-[var(--t-primary)] text-[var(--t-primary)] bg-[var(--t-primary-soft)] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Bill</span>
            </button>
            <button
              type="submit"
              disabled={cart.length === 0}
              className="py-2.5 px-3 rounded-lg text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer disabled:opacity-40"
            >
              Generate GST Bill · {formatINR(totals.grandTotal)}
            </button>
          </div>
        </form>
      </div>

      {/* Contained POS Tax Invoice Preview Modal */}
      {showPreviewBill && cart.length > 0 && (
        <div
          className={`${
            contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
          } bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4`}
          role="dialog"
          aria-modal="true"
          aria-label="POS Bill Preview"
        >
          <div
            className={`w-full max-w-lg ${
              contained ? 'max-h-[92%]' : 'max-h-[90vh]'
            } overflow-y-auto bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl shadow-2xl`}
          >
            <div className="px-5 py-3.5 border-b border-[var(--t-border)] flex items-center justify-between bg-[var(--t-subtle)]">
              <div className="text-xs font-semibold text-[var(--t-text)]">
                GST Tax Invoice Preview · Review Before Confirming
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewBill(false)}
                className="p-1 text-[var(--t-muted)] hover:text-[var(--t-text)] cursor-pointer"
                aria-label="Close bill preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="text-center border-b border-dashed border-[var(--t-border)] pb-3 space-y-0.5">
                <div className="text-base font-bold text-[var(--t-text)]">{shopProfile.shopName}</div>
                <div className="text-[11px] text-[var(--t-muted)]">
                  {shopProfile.addressLine}, {shopProfile.city} — {shopProfile.pinCode}
                </div>
                <div className="text-[11px] font-mono text-[var(--t-muted)]">
                  GSTIN: {shopProfile.gstin} · Tel: {shopProfile.ownerPhone}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] border-b border-dashed border-[var(--t-border)] pb-3">
                <div>
                  <div className="text-[var(--t-muted)]">Customer</div>
                  <div className="font-semibold text-[var(--t-text)]">
                    {customerName.trim() || 'Walk-in Customer'}
                  </div>
                  <div className="font-mono text-[var(--t-muted)]">
                    {customerPhone.trim() || '+91 98400 00000'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[var(--t-muted)]">Provisional Invoice</div>
                  <div className="font-mono font-semibold text-[var(--t-text)]">POS-DRAFT-2026</div>
                  <div className="font-mono text-[var(--t-muted)]">
                    {new Date().toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    · {paymentMethod}
                  </div>
                </div>
              </div>

              <div className="border border-[var(--t-border)] rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--t-subtle)] text-[11px] text-[var(--t-text-secondary)] border-b border-[var(--t-border)]">
                      <th className="py-2 px-3">Item & Variant</th>
                      <th className="py-2 px-2 text-center">Qty</th>
                      <th className="py-2 px-2 text-right">Rate</th>
                      <th className="py-2 px-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--t-border)] text-[11px]">
                    {cart.map((line, i) => {
                      const variant = line.product.weights[line.weightIdx] ?? line.product.weights[0];
                      const rate = variant?.price ?? 0;
                      return (
                        <tr key={`${line.product.id}-${i}`}>
                          <td className="py-2 px-3">
                            <div className="font-medium text-[var(--t-text)]">{line.product.name}</div>
                            <div className="text-[10px] text-[var(--t-muted)]">{variant?.label}</div>
                          </td>
                          <td className="py-2 px-2 text-center font-mono">{line.qty}</td>
                          <td className="py-2 px-2 text-right font-mono">{formatINR(rate)}</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-[var(--t-text)]">
                            {formatINR(rate * line.qty)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg p-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-[var(--t-text-secondary)]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatINR(totals.subtotal)}</span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Counter Discount</span>
                    <span className="font-mono tabular-nums">− {formatINR(totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--t-text-secondary)]">
                  <span>CGST (2.5%) + SGST (2.5%)</span>
                  <span className="font-mono tabular-nums">{formatINR(totals.tax)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[var(--t-text)] border-t border-[var(--t-border)] pt-1.5">
                  <span>Net Payable</span>
                  <span className="font-mono tabular-nums">{formatINR(totals.grandTotal)}</span>
                </div>
                {paymentMethod === 'POS Cash' && Number(cashTendered) > 0 && (
                  <div className="flex justify-between text-[11px] text-emerald-700 pt-1">
                    <span>Cash Tendered ({formatINR(Number(cashTendered))})</span>
                    <span className="font-mono font-semibold">
                      Change Return: {formatINR(totals.changeDue)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowPreviewBill(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--t-border)] text-[var(--t-text)] font-medium cursor-pointer"
                >
                  Back & Edit
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-subtle)] text-[var(--t-text)] font-medium cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Preview</span>
                </button>
                <button
                  type="button"
                  onClick={finalizePosBill}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm & Generate Final Bill</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
