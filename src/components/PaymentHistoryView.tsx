import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  CheckCircle2,
  Clock,
  RotateCcw,
  FileText,
  X,
  Printer,
  Copy,
  Check,
  Plus,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';
import {
  AccountPerspective,
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
  ShopOwnerProfile,
} from '../types/cakeshop';
import { downloadCSV, formatINR } from '../utils/formatters';
import { PaginationBar } from './PaginationBar';
import { PaymentGatewayModal } from './PaymentGatewayModal';

interface PaymentHistoryViewProps {
  perspective: AccountPerspective;
  payments: PaymentTransaction[];
  shopProfile?: ShopOwnerProfile;
  contained?: boolean;
  initialStatusFilter?: string;
  focusedPaymentId?: string | null;
  onClearFocus?: () => void;
  onSettleBalance: (paymentId: string, amount: number, method: PaymentMethod) => void;
  onAddPayment: (newPayment: PaymentTransaction) => void;
  onUpdateShopProfile?: (updated: ShopOwnerProfile) => void;
}

const STATUS_TABS = [
  'All',
  'Fully Paid',
  'Advance Paid',
  'Partially Paid',
  'Pending Balance',
  'Refunded',
] as const;

const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Net Banking',
  'POS Cash',
  'Cash on Delivery',
  'Split Payment',
];

export function PaymentHistoryView({
  perspective,
  payments,
  shopProfile,
  contained = false,
  initialStatusFilter = 'All',
  focusedPaymentId,
  onClearFocus,
  onSettleBalance,
  onAddPayment,
  onUpdateShopProfile,
}: PaymentHistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [methodFilter, setMethodFilter] = useState<string>('All');
  const [selectedPayment, setSelectedPayment] = useState<PaymentTransaction | null>(null);
  const [settleTarget, setSettleTarget] = useState<PaymentTransaction | null>(null);
  const [gatewaySettleTarget, setGatewaySettleTarget] = useState<PaymentTransaction | null>(null);
  const [autoCapture, setAutoCapture] = useState(true);
  const [settleAmount, setSettleAmount] = useState<string>('');
  const [settleMethod, setSettleMethod] = useState<PaymentMethod>('UPI');
  const [copiedRef, setCopiedRef] = useState(false);
  const [page, setPage] = useState(1);

  // New POS / Manual Payment Modal State
  const [showNewPaymentModal, setShowNewPaymentModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('+91 ');
  const [newItemName, setNewItemName] = useState('Belgian Dark Truffle Cake (1 kg)');
  const [newAmount, setNewAmount] = useState('1350');
  const [newMethod, setNewMethod] = useState<PaymentMethod>('UPI');

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    if (focusedPaymentId) {
      const match = payments.find((p) => p.id === focusedPaymentId);
      if (match) {
        setSelectedPayment(match);
      }
    }
  }, [focusedPaymentId, payments]);

  const scopedPayments = useMemo(() => {
    if (perspective === 'owner') return payments;
    return payments.filter((p) => p.customerId === 'CUST-2048');
  }, [payments, perspective]);

  const filteredPayments = useMemo(() => {
    return scopedPayments.filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.invoiceNumber.toLowerCase().includes(q) ||
        p.orderNumber.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        p.gatewayRef.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Pending Balance'
          ? p.remainingBalance > 0
          : p.status === statusFilter);

      const matchesMethod = methodFilter === 'All' || p.paymentMethod === methodFilter;

      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [scopedPayments, searchQuery, statusFilter, methodFilter]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedPayments = filteredPayments.slice((safePage - 1) * pageSize, safePage * pageSize);

  const summaryTotals = useMemo(() => {
    const paid = scopedPayments.reduce((s, p) => s + p.paidAmount, 0);
    const pending = scopedPayments.reduce((s, p) => s + p.remainingBalance, 0);
    const refunded = scopedPayments
      .filter((p) => p.status === 'Refunded')
      .reduce((s, p) => s + p.totalAmount, 0);
    return { paid, pending, refunded, count: scopedPayments.length };
  }, [scopedPayments]);

  const handleOpenSettle = (payment: PaymentTransaction) => {
    if (perspective === 'customer') {
      setGatewaySettleTarget(payment);
      return;
    }
    setSettleTarget(payment);
    setSettleAmount(String(payment.remainingBalance));
    setSettleMethod(payment.paymentMethod === 'Cash on Delivery' ? 'POS Cash' : 'UPI');
  };

  const handleConfirmSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleTarget) return;
    const numericAmt = Number(settleAmount);
    if (!Number.isFinite(numericAmt) || numericAmt <= 0) return;
    const capped = Math.min(numericAmt, settleTarget.remainingBalance);
    onSettleBalance(settleTarget.id, capped, settleMethod);

    if (selectedPayment?.id === settleTarget.id) {
      const nextPaid = selectedPayment.paidAmount + capped;
      const nextRemaining = Math.max(0, selectedPayment.remainingBalance - capped);
      setSelectedPayment({
        ...selectedPayment,
        paidAmount: nextPaid,
        remainingBalance: nextRemaining,
        status: nextRemaining === 0 ? 'Fully Paid' : 'Partially Paid',
      });
    }
    setSettleTarget(null);
  };

  const handleCreateManualPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(1, Number(newAmount) || 0);
    const tax = Math.round(amt * 0.05);
    const total = amt + tax;
    const now = new Date();
    const idSuffix = Math.floor(91000 + Math.random() * 8999);

    const record: PaymentTransaction = {
      id: `PAY-${idSuffix}`,
      invoiceNumber: `POS-2026-${Math.floor(2000 + Math.random() * 999)}`,
      orderNumber: `POS-360-${Math.floor(8000 + Math.random() * 999)}`,
      customerId: perspective === 'customer' ? 'CUST-2048' : `CUST-${Math.floor(3000 + Math.random() * 999)}`,
      customerName: newCustName.trim() || (perspective === 'customer' ? 'Keerthana Aravind' : 'Walk-in Customer'),
      customerPhone: newCustPhone.trim() || '+91 98400 00000',
      shopName: 'Velvet Crumb Patisserie',
      orderType: 'POS Counter',
      fulfillmentType: 'Counter Sale',
      paymentMethod: newMethod,
      gatewayRef: `${newMethod.toUpperCase().replace(/\s+/g, '')}/${idSuffix}`,
      dateTime: now.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }) + ', ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      dateISO: now.toISOString().slice(0, 10),
      subtotal: amt,
      discount: 0,
      deliveryCharge: 0,
      taxAmount: tax,
      totalAmount: total,
      paidAmount: total,
      remainingBalance: 0,
      status: 'Fully Paid',
      notes: 'Recorded directly via Cake Shop 360 billing register.',
      items: [
        {
          name: newItemName.trim() || 'Signature Cake Order',
          variant: 'Standard Counter Pack',
          qty: 1,
          unitPrice: amt,
          total: amt,
        },
      ],
    };

    onAddPayment(record);
    setShowNewPaymentModal(false);
    setNewCustName('');
    setSelectedPayment(record);
  };

  const handleCopyRef = (ref: string) => {
    navigator.clipboard?.writeText(ref).catch(() => {});
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  const handleExportCSV = () => {
    downloadCSV(
      `cakeshop360-payment-history-${perspective}.csv`,
      [
        'Payment ID',
        'Invoice Number',
        'Order Number',
        'Customer',
        'Order Type',
        'Method',
        'Gateway Ref',
        'Date & Time',
        'Total (INR)',
        'Paid (INR)',
        'Remaining Balance (INR)',
        'Status',
      ],
      filteredPayments.map((p) => [
        p.id,
        p.invoiceNumber,
        p.orderNumber,
        p.customerName,
        p.orderType,
        p.paymentMethod,
        p.gatewayRef,
        p.dateTime,
        p.totalAmount,
        p.paidAmount,
        p.remainingBalance,
        p.status,
      ])
    );
  };

  const renderStatus = (status: PaymentStatus) => {
    switch (status) {
      case 'Fully Paid':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Fully Paid</span>
          </span>
        );
      case 'Advance Paid':
      case 'Partially Paid':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{status}</span>
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Pending (COD)</span>
          </span>
        );
      case 'Refunded':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Refunded</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[var(--t-border)] pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--t-muted)]">
            {perspective === 'owner'
              ? 'Unified Online, POS Counter, Bulk Quotation & Group Order Settlements'
              : 'Your Orders, Advance Deposits, Remaining Balances & GST Invoices'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--t-text)]">
            Payment History & Invoices
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg hover:bg-[var(--t-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          {perspective === 'owner' && (
            <button
              type="button"
              onClick={() => setShowNewPaymentModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record POS Payment</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5">
          <div className="text-xs font-medium text-[var(--t-muted)]">
            {perspective === 'owner' ? 'Total Amount Collected' : 'Total Amount Paid'}
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-emerald-700">
            {formatINR(summaryTotals.paid)}
          </div>
          <div className="mt-1 text-xs text-[var(--t-muted)] font-mono tabular-nums">
            Across {summaryTotals.count} recorded transactions
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5">
          <div className="text-xs font-medium text-[var(--t-muted)]">Remaining Balance Due</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-amber-700">
            {formatINR(summaryTotals.pending)}
          </div>
          <div className="mt-1 text-xs text-[var(--t-muted)]">
            Pre-bookings, bulk orders & pending COD
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5">
          <div className="text-xs font-medium text-[var(--t-muted)]">Refunds Processed</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[var(--t-text)]">
            {formatINR(summaryTotals.refunded)}
          </div>
          <div className="mt-1 text-xs text-[var(--t-muted)]">
            Verified gateway & cancellation reversals
          </div>
        </div>
      </div>

      {/* Shopkeeper Payment Gateway Integration Card */}
      {perspective === 'owner' && (
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              <span>CakePay 360 · Razorpay Gateway Connected & Live</span>
            </div>
            <div className="text-xs text-[var(--t-text-secondary)]">
              Merchant UPI VPA: <span className="font-mono font-semibold text-[var(--t-text)]">velvetcrumb@okicici</span> · Accepted Modes: UPI QR/GPay/PhonePe, Visa/Mastercard/RuPay, Net Banking & COD
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setAutoCapture((v) => !v)}
              style={
                autoCapture
                  ? {
                      backgroundColor: 'var(--t-success-bg)',
                      borderColor: 'var(--t-success-border)',
                      color: 'var(--t-success-text)',
                    }
                  : undefined
              }
              className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                autoCapture
                  ? ''
                  : 'border-[var(--t-border)] bg-[var(--t-subtle)] text-[var(--t-text-secondary)]'
              }`}
            >
              Auto-Settlement: {autoCapture ? 'ON' : 'Manual'}
            </button>
            {shopProfile && onUpdateShopProfile && (
              <button
                type="button"
                onClick={() =>
                  onUpdateShopProfile({
                    ...shopProfile,
                    codEnabled: !shopProfile.codEnabled,
                  })
                }
                className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                  shopProfile.codEnabled
                    ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                    : 'border-[var(--t-border)] bg-[var(--t-subtle)] text-[var(--t-text-secondary)]'
                }`}
              >
                Cash on Delivery: {shopProfile.codEnabled ? 'Enabled' : 'Disabled'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-4 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--t-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by invoice #, order #, customer, or reference..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="method-filter" className="text-xs font-medium text-[var(--t-text-secondary)] whitespace-nowrap">
              Method:
            </label>
            <select
              id="method-filter"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium text-[var(--t-text)] bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
            >
              <option value="All">All Payment Methods</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                  : 'bg-[var(--t-subtle)] text-[var(--t-text-secondary)] hover:text-[var(--t-text)] hover:opacity-85'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
        {filteredPayments.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-[var(--t-text)]">
              No payment records match your current filters
            </p>
            <p className="text-xs text-[var(--t-muted)]">
              Try clearing the search term or switching back to All payment statuses.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('All');
                setMethodFilter('All');
              }}
              className="mt-2 inline-flex items-center px-3.5 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-subtle)] rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--t-border)] bg-[var(--t-subtle)] text-xs font-medium text-[var(--t-text-secondary)]">
                  <th className="py-3 px-5">Invoice & Order</th>
                  <th className="py-3 px-4">Date & Channel</th>
                  {perspective === 'owner' && <th className="py-3 px-4">Customer</th>}
                  <th className="py-3 px-4">Payment Mode</th>
                  <th className="py-3 px-4 text-right">Order Total</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--t-border)] text-sm">
                {pagedPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    onClick={() => setSelectedPayment(payment)}
                    className="hover:bg-[var(--t-subtle)] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-[var(--t-text)]">
                        {payment.invoiceNumber}
                      </div>
                      <div className="text-xs text-[var(--t-muted)] font-mono">
                        {payment.orderNumber}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-xs font-mono tabular-nums text-[var(--t-text-secondary)]">
                        {payment.dateTime}
                      </div>
                      <div className="text-xs text-[var(--t-muted)]">
                        {payment.orderType} · {payment.fulfillmentType}
                      </div>
                    </td>

                    {perspective === 'owner' && (
                      <td className="py-3.5 px-4">
                        <div className="text-sm font-medium text-[var(--t-text)] max-w-[190px] truncate">
                          {payment.customerName}
                        </div>
                        <div className="text-xs font-mono text-[var(--t-muted)]">
                          {payment.customerPhone}
                        </div>
                      </td>
                    )}

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-xs font-medium text-[var(--t-text)]">
                        {payment.paymentMethod}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--t-muted)] max-w-[140px] truncate">
                        {payment.gatewayRef}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--t-text)] whitespace-nowrap">
                      {formatINR(payment.totalAmount)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-emerald-700 whitespace-nowrap">
                      {formatINR(payment.paidAmount)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                      <span
                        className={
                          payment.remainingBalance > 0 ? 'text-amber-700' : 'text-slate-400'
                        }
                      >
                        {formatINR(payment.remainingBalance)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatus(payment.status)}
                    </td>

                    <td
                      className="py-3.5 px-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-2">
                        {payment.remainingBalance > 0 && (
                          <button
                            type="button"
                            onClick={() => handleOpenSettle(payment)}
                            className="px-2.5 py-1.5 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-md hover:bg-[#881337] transition-colors cursor-pointer"
                          >
                            {perspective === 'owner' ? 'Collect Due' : 'Pay Balance'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedPayment(payment)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-subtle)] rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PaginationBar
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredPayments.length}
        onPageChange={setPage}
      />

      {/* Invoice / Receipt Drawer */}
      {selectedPayment && (
        <div
          className={`${
            contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
          } flex justify-end bg-slate-950/50 backdrop-blur-[2px]`}
        >
          <div className="w-full max-w-lg bg-[var(--t-card)] text-[var(--t-text)] h-full border-l border-[var(--t-border)] flex flex-col justify-between overflow-y-auto">
            <div className="p-6 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[var(--t-border)] pb-4">
                <div>
                  <p className="text-xs font-medium text-[var(--t-muted)]">
                    Tax Invoice & Payment Receipt
                  </p>
                  <h2 className="text-lg font-semibold font-mono text-[var(--t-text)] mt-0.5">
                    {selectedPayment.invoiceNumber}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPayment(null);
                    onClearFocus?.();
                  }}
                  aria-label="Close receipt drawer"
                  className="p-2 text-[var(--t-muted)] hover:text-[var(--t-text)] rounded-lg hover:bg-[var(--t-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Meta Details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-[var(--t-muted)]">Order Reference</div>
                  <div className="mt-1 font-mono font-medium text-[var(--t-text)]">
                    {selectedPayment.orderNumber}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--t-muted)]">Transaction Date</div>
                  <div className="mt-1 font-mono text-[var(--t-text)]">
                    {selectedPayment.dateTime}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--t-muted)]">Customer</div>
                  <div className="mt-1 font-medium text-[var(--t-text)]">
                    {selectedPayment.customerName}
                  </div>
                  <div className="font-mono text-[var(--t-muted)]">{selectedPayment.customerPhone}</div>
                </div>
                <div>
                  <div className="text-[var(--t-muted)]">Order & Fulfillment</div>
                  <div className="mt-1 font-medium text-[var(--t-text)]">
                    {selectedPayment.orderType}
                  </div>
                  <div className="text-[var(--t-muted)]">{selectedPayment.fulfillmentType}</div>
                </div>
              </div>

              {/* Gateway Ref + Status */}
              <div className="bg-[var(--t-subtle)] border border-[var(--t-border)] rounded-lg p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs text-[var(--t-muted)]">
                    {selectedPayment.paymentMethod} · Reference ID
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-medium text-[var(--t-text)] truncate">
                    {selectedPayment.gatewayRef}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {renderStatus(selectedPayment.status)}
                  <button
                    type="button"
                    onClick={() => handleCopyRef(selectedPayment.gatewayRef)}
                    className="p-1.5 text-[var(--t-text-secondary)] hover:text-[var(--t-text)] bg-[var(--t-card)] border border-[var(--t-border)] rounded-md cursor-pointer"
                    title="Copy transaction reference"
                  >
                    {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Itemized Breakdown */}
              <div>
                <h3 className="text-xs font-semibold text-[var(--t-text-secondary)] mb-3">
                  Itemized Summary
                </h3>
                <div className="border border-[var(--t-border)] rounded-lg divide-y divide-[var(--t-border)]">
                  {selectedPayment.items.map((item, idx) => (
                    <div key={idx} className="p-3.5 flex items-start justify-between gap-3 text-sm">
                      <div>
                        <div className="font-medium text-[var(--t-text)]">{item.name}</div>
                        <div className="text-xs text-[var(--t-muted)]">
                          {item.variant} · Qty {item.qty} × {formatINR(item.unitPrice)}
                        </div>
                      </div>
                      <div className="font-mono tabular-nums font-medium text-[var(--t-text)] shrink-0">
                        {formatINR(item.total)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="border-t border-[var(--t-border)] pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-[var(--t-text-secondary)]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatINR(selectedPayment.subtotal)}</span>
                </div>
                {selectedPayment.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount Applied</span>
                    <span className="font-mono tabular-nums">− {formatINR(selectedPayment.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--t-text-secondary)]">
                  <span>Delivery Charges</span>
                  <span className="font-mono tabular-nums">
                    {selectedPayment.deliveryCharge === 0 ? 'Free' : formatINR(selectedPayment.deliveryCharge)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--t-text-secondary)]">
                  <span>GST (5%)</span>
                  <span className="font-mono tabular-nums">{formatINR(selectedPayment.taxAmount)}</span>
                </div>
                <div className="flex justify-between font-semibold text-[var(--t-text)] border-t border-[var(--t-border)] pt-2.5">
                  <span>Grand Total</span>
                  <span className="font-mono tabular-nums">{formatINR(selectedPayment.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Amount Paid</span>
                  <span className="font-mono tabular-nums">{formatINR(selectedPayment.paidAmount)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className={selectedPayment.remainingBalance > 0 ? 'text-amber-700' : 'text-[var(--t-muted)]'}>
                    Remaining Balance
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      selectedPayment.remainingBalance > 0 ? 'text-amber-700' : 'text-[var(--t-muted)]'
                    }`}
                  >
                    {formatINR(selectedPayment.remainingBalance)}
                  </span>
                </div>
              </div>

              {selectedPayment.notes && (
                <div className="text-xs text-[var(--t-text-secondary)] bg-[var(--t-subtle)] border border-[var(--t-border)] rounded-lg p-3.5">
                  <span className="font-medium text-[var(--t-text)]">Note: </span>
                  {selectedPayment.notes}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-[var(--t-border)] bg-[var(--t-subtle)] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg hover:opacity-85 transition-opacity cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>

              {selectedPayment.remainingBalance > 0 && (
                <button
                  type="button"
                  onClick={() => handleOpenSettle(selectedPayment)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>
                    {perspective === 'owner' ? 'Collect Remaining Balance' : 'Pay Remaining Balance'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settle Remaining Balance Modal */}
      {settleTarget && (
        <div
          className={`${
            contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
          } flex items-center justify-center p-4 bg-slate-900/40`}
        >
          <form
            onSubmit={handleConfirmSettle}
            className="w-full max-w-md bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-[var(--t-text)]">
                  {perspective === 'owner' ? 'Collect Remaining Balance' : 'Pay Remaining Balance'}
                </h3>
                <p className="text-xs text-[var(--t-muted)] mt-0.5 font-mono">
                  {settleTarget.invoiceNumber} · Due {formatINR(settleTarget.remainingBalance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettleTarget(null)}
                className="p-1.5 text-slate-400 hover:text-[var(--t-text-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--t-text-secondary)] mb-1.5">
                  Payment Amount (INR)
                </label>
                <input
                  type="number"
                  min={1}
                  max={settleTarget.remainingBalance}
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--t-text-secondary)] mb-1.5">
                  Payment Method
                </label>
                <select
                  value={settleMethod}
                  onChange={(e) => setSettleMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg bg-[var(--t-bg)] text-[var(--t-text)] focus:outline-none focus:border-[var(--t-primary)]"
                >
                  <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="POS Cash">Counter Cash</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettleTarget(null)}
                className="px-4 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-subtle)] rounded-lg hover:opacity-85 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:opacity-90 cursor-pointer"
              >
                Confirm Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record POS Payment Modal */}
      {showNewPaymentModal && (
        <div
          className={`${
            contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
          } flex items-center justify-center p-4 bg-slate-900/40`}
        >
          <form
            onSubmit={handleCreateManualPayment}
            className={`w-full max-w-md ${
              contained ? 'max-h-[92%] overflow-y-auto' : ''
            } bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-4 shadow-xl`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-[var(--t-text)]">Record POS Counter Payment</h3>
                <p className="text-xs text-[var(--t-muted)] mt-0.5">
                  Generates a new invoice and updates payment history & reports
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPaymentModal(false)}
                className="p-1.5 text-slate-400 hover:text-[var(--t-text-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--t-text-secondary)] mb-1">Customer Name</label>
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g. Rajeshwari K."
                  className="w-full px-3 py-2 text-sm bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--t-text-secondary)] mb-1">Mobile Number</label>
                <input
                  type="text"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--t-text-secondary)] mb-1">Product / Cake Description</label>
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--t-text-secondary)] mb-1">Subtotal (INR)</label>
                  <input
                    type="number"
                    min={50}
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--t-text-secondary)] mb-1">Method</label>
                  <select
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg bg-[var(--t-bg)] text-[var(--t-text)] focus:outline-none focus:border-[var(--t-primary)]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="POS Cash">POS Cash</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewPaymentModal(false)}
                className="px-4 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-subtle)] rounded-lg hover:opacity-85 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:opacity-90 cursor-pointer"
              >
                Generate Invoice
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customer Payment Gateway Modal for Paying Remaining Balances */}
      {gatewaySettleTarget && (
        <PaymentGatewayModal
          isOpen={true}
          contained={contained}
          amount={gatewaySettleTarget.remainingBalance}
          orderSummary={`Balance Settlement · ${gatewaySettleTarget.orderNumber} (${gatewaySettleTarget.invoiceNumber})`}
          customerName={gatewaySettleTarget.customerName}
          customerPhone={gatewaySettleTarget.customerPhone}
          shopName={gatewaySettleTarget.shopName}
          initialMethod={
            gatewaySettleTarget.paymentMethod === 'Cash on Delivery'
              ? 'UPI'
              : gatewaySettleTarget.paymentMethod
          }
          allowCod={false}
          onClose={() => setGatewaySettleTarget(null)}
          onPaymentSuccess={(result) => {
            onSettleBalance(
              gatewaySettleTarget.id,
              gatewaySettleTarget.remainingBalance,
              result.method
            );
            if (selectedPayment?.id === gatewaySettleTarget.id) {
              setSelectedPayment({
                ...selectedPayment,
                paidAmount: selectedPayment.paidAmount + selectedPayment.remainingBalance,
                remainingBalance: 0,
                paymentMethod: result.method,
                status: 'Fully Paid',
              });
            }
            setGatewaySettleTarget(null);
          }}
        />
      )}
    </div>
  );
}
