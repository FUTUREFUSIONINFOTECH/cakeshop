import { useMemo, useState } from 'react';
import { Download, Printer, ArrowUpRight, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import {
  AccountPerspective,
  CatalogProduct,
  OrderRecord,
  PaymentTransaction,
  SalesSeriesPoint,
} from '../types/cakeshop';
import {
  CATEGORY_REVENUE_BREAKDOWN,
  PRODUCT_PERFORMANCE,
  SALES_SERIES_BY_RANGE,
} from '../data/mockData';
import { downloadCSV, formatCompactINR, formatINR } from '../utils/formatters';
import { SmartImage } from './SmartImage';
import { PaginationBar } from './PaginationBar';

interface ReportsViewProps {
  perspective: AccountPerspective;
  payments: PaymentTransaction[];
  orders: OrderRecord[];
  products?: CatalogProduct[];
  onOpenPayments: (statusFilter?: string) => void;
}

type DateRangeKey = '7d' | '30d' | 'quarter';
type ReportSectionTab = 'sales' | 'financial' | 'products' | 'bulk_group';

export function ReportsView({
  perspective,
  payments,
  orders,
  products,
  onOpenPayments,
}: ReportsViewProps) {
  const [dateRange, setDateRange] = useState<DateRangeKey>('7d');
  const [activeReportTab, setActiveReportTab] = useState<ReportSectionTab>('sales');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [productPage, setProductPage] = useState(1);

  const reportProducts = useMemo(() => {
    if (!products || products.length === 0) return PRODUCT_PERFORMANCE;
    const perfMap = new Map(PRODUCT_PERFORMANCE.map((item) => [item.id, item]));
    return products.map((prod) => {
      const perf = perfMap.get(prod.id);
      return {
        id: prod.id,
        sku: prod.sku,
        name: prod.name,
        category: prod.category,
        imageUrl: prod.imageUrl,
        unitsSold: perf?.unitsSold ?? 12,
        revenue: perf?.revenue ?? (prod.weights[0]?.price ?? 750) * 12,
        avgRating: prod.rating,
        stockQty: prod.stockQty,
        availability:
          prod.availability === 'Out of Stock' ? 'Low Stock' : prod.availability,
      };
    });
  }, [products]);

  const prodPageSize = 5;
  const prodTotalPages = Math.max(1, Math.ceil(reportProducts.length / prodPageSize));
  const safeProdPage = Math.min(productPage, prodTotalPages);
  const pagedReportProducts = reportProducts.slice(
    (safeProdPage - 1) * prodPageSize,
    safeProdPage * prodPageSize
  );

  const visiblePayments = useMemo(() => {
    if (perspective === 'owner') return payments;
    return payments.filter((p) => p.customerId === 'CUST-2048');
  }, [payments, perspective]);

  const visibleOrders = useMemo(() => {
    if (perspective === 'owner') return orders;
    return orders.filter((o) => o.customerName.includes('Keerthana'));
  }, [orders, perspective]);

  const seriesData: SalesSeriesPoint[] = SALES_SERIES_BY_RANGE[dateRange];

  const ledgerMetrics = useMemo(() => {
    const totalBilled = visiblePayments
      .filter((p) => p.status !== 'Refunded')
      .reduce((acc, p) => acc + p.totalAmount, 0);
    const totalCollected = visiblePayments.reduce((acc, p) => acc + p.paidAmount, 0);
    const pendingBalance = visiblePayments.reduce((acc, p) => acc + p.remainingBalance, 0);
    const totalRefunded = visiblePayments
      .filter((p) => p.status === 'Refunded')
      .reduce((acc, p) => acc + p.totalAmount, 0);
    const totalTax = visiblePayments
      .filter((p) => p.status !== 'Refunded')
      .reduce((acc, p) => acc + p.taxAmount, 0);
    const totalDiscount = visiblePayments
      .filter((p) => p.status !== 'Refunded')
      .reduce((acc, p) => acc + p.discount, 0);

    const byMethod = visiblePayments.reduce<Record<string, number>>((acc, p) => {
      if (p.paidAmount > 0) {
        acc[p.paymentMethod] = (acc[p.paymentMethod] || 0) + p.paidAmount;
      }
      return acc;
    }, {});

    return {
      totalBilled,
      totalCollected,
      pendingBalance,
      totalRefunded,
      totalTax,
      totalDiscount,
      byMethod,
    };
  }, [visiblePayments]);

  const seriesTotals = useMemo(() => {
    const online = seriesData.reduce((s, d) => s + d.onlineSales, 0);
    const pos = seriesData.reduce((s, d) => s + d.posSales, 0);
    const bulkGroup = seriesData.reduce((s, d) => s + d.bulkAndGroupSales, 0);
    const ordersCount = seriesData.reduce((s, d) => s + d.ordersCount, 0);
    return {
      online,
      pos,
      bulkGroup,
      combined: online + pos + bulkGroup,
      ordersCount,
    };
  }, [seriesData]);

  const maxBarTotal = useMemo(() => {
    return Math.max(
      ...seriesData.map((d) => d.onlineSales + d.posSales + d.bulkAndGroupSales),
      1
    );
  }, [seriesData]);

  const handleExportReport = () => {
    if (activeReportTab === 'products') {
      downloadCSV(
        `cakeshop360-product-report-${dateRange}.csv`,
        ['SKU', 'Product Name', 'Category', 'Units Sold', 'Revenue (INR)', 'Rating', 'Stock Qty', 'Availability'],
        PRODUCT_PERFORMANCE.map((item) => [
          item.sku,
          item.name,
          item.category,
          item.unitsSold,
          item.revenue,
          item.avgRating,
          item.stockQty,
          item.availability,
        ])
      );
      return;
    }

    if (activeReportTab === 'financial') {
      downloadCSV(
        `cakeshop360-financial-report-${perspective}.csv`,
        ['Payment ID', 'Invoice #', 'Order #', 'Order Type', 'Method', 'Total (INR)', 'Paid (INR)', 'Balance (INR)', 'Status', 'Date'],
        visiblePayments.map((p) => [
          p.id,
          p.invoiceNumber,
          p.orderNumber,
          p.orderType,
          p.paymentMethod,
          p.totalAmount,
          p.paidAmount,
          p.remainingBalance,
          p.status,
          p.dateTime,
        ])
      );
      return;
    }

    downloadCSV(
      `cakeshop360-sales-report-${dateRange}.csv`,
      ['Period', 'Online Sales (INR)', 'POS Sales (INR)', 'Bulk & Group (INR)', 'Total Sales (INR)', 'Orders Count'],
      seriesData.map((d) => [
        d.label,
        d.onlineSales,
        d.posSales,
        d.bulkAndGroupSales,
        d.onlineSales + d.posSales + d.bulkAndGroupSales,
        d.ordersCount,
      ])
    );
  };

  return (
    <div className="space-y-8">
      {/* Page Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[var(--t-border)] pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--t-muted)]">
            {perspective === 'owner'
              ? 'Velvet Crumb Patisserie · Online, POS, Bulk & Group Analytics'
              : 'Keerthana Aravind · Personal Order & Spend Summary'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--t-text)]">
            Reports & Business Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          {perspective === 'owner' && (
            <div className="inline-flex items-center p-1 bg-[var(--t-subtle)] border border-[var(--t-border)] rounded-lg">
              {(
                [
                  { key: '7d', label: '7 Days' },
                  { key: '30d', label: '30 Days' },
                  { key: 'quarter', label: 'Quarter' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDateRange(opt.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    dateRange === opt.key
                      ? 'bg-[var(--t-card)] text-[var(--t-text)] shadow-xs'
                      : 'text-[var(--t-text-secondary)] hover:text-[var(--t-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg hover:bg-[var(--t-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5">
          <div className="text-xs font-medium text-[var(--t-muted)]">
            {perspective === 'owner'
              ? `Gross Revenue (${dateRange === '7d' ? '7 Days' : dateRange === '30d' ? '30 Days' : 'Q4'})`
              : 'Total Order Value'}
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[var(--t-text)]">
            {perspective === 'owner'
              ? formatINR(seriesTotals.combined)
              : formatINR(ledgerMetrics.totalBilled)}
          </div>
          <div className="mt-2 text-xs text-[var(--t-muted)]">
            {perspective === 'owner'
              ? `${seriesTotals.ordersCount} orders · Online, POS & Bulk`
              : `${visibleOrders.length} active & completed orders`}
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5">
          <div className="text-xs font-medium text-[var(--t-muted)]">
            {perspective === 'owner' ? 'Settled Collections (Ledger)' : 'Amount Paid to Date'}
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-emerald-700">
            {formatINR(ledgerMetrics.totalCollected)}
          </div>
          <div className="mt-2 text-xs text-[var(--t-muted)]">
            UPI, Cards, Net Banking & POS Cash
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5">
          <div className="text-xs font-medium text-[var(--t-muted)]">Pending Remaining Balance</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-amber-700">
            {formatINR(ledgerMetrics.pendingBalance)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-[var(--t-muted)]">Advance & COD dues</span>
            <button
              type="button"
              onClick={() => onOpenPayments('Pending Balance')}
              className="inline-flex items-center gap-1 font-medium text-[var(--t-primary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Review</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5">
          <div className="text-xs font-medium text-[var(--t-muted)]">
            {perspective === 'owner' ? 'POS Counter Share' : 'Discounts & Savings'}
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[var(--t-text)]">
            {perspective === 'owner'
              ? `${Math.round((seriesTotals.pos / Math.max(seriesTotals.combined, 1)) * 100)}%`
              : formatINR(ledgerMetrics.totalDiscount)}
          </div>
          <div className="mt-2 text-xs text-[var(--t-muted)]">
            {perspective === 'owner'
              ? `${formatINR(seriesTotals.pos)} physical counter sales`
              : `Tax GST paid: ${formatINR(ledgerMetrics.totalTax)}`}
          </div>
        </div>
      </div>

      {/* Report Category Sub-Navigation */}
      <div className="flex items-center gap-1 border-b border-[var(--t-border)] overflow-x-auto no-print">
        {(
          [
            { key: 'sales', label: 'Sales & Channels' },
            { key: 'financial', label: 'Financial & Tax Summary' },
            { key: 'products', label: 'Products & Stock' },
            { key: 'bulk_group', label: 'Bulk & Group Orders' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveReportTab(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeReportTab === tab.key
                ? 'border-[var(--t-primary)] text-[var(--t-primary)]'
                : 'border-transparent text-[var(--t-text-secondary)] hover:text-[var(--t-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Section 1: Sales & Channel Analytics */}
      {activeReportTab === 'sales' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Interactive Stacked Channel Chart */}
          <div className="xl:col-span-2 bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
              <div>
                <h2 className="text-base font-semibold text-[var(--t-text)]">
                  Channel Revenue Breakdown
                </h2>
                <p className="text-xs text-[var(--t-muted)] mt-0.5">
                  Synchronized Online Storefront, Physical POS Counter, and Bulk/Group Orders
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[var(--t-text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span style={{ backgroundColor: 'var(--t-chart-1)' }} className="w-2.5 h-2.5 rounded-xs" />
                  Online
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span style={{ backgroundColor: 'var(--t-chart-2)' }} className="w-2.5 h-2.5 rounded-xs" />
                  POS Counter
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span style={{ backgroundColor: 'var(--t-chart-3)' }} className="w-2.5 h-2.5 rounded-xs" />
                  Bulk & Group
                </span>
              </div>
            </div>

            {/* Clean Responsive Bar Chart */}
            <div className="relative pt-4">
              <div className="grid grid-cols-7 gap-3 items-end h-64 border-b border-[var(--t-border)] pb-3"
                style={{ gridTemplateColumns: `repeat(${seriesData.length}, minmax(0, 1fr))` }}
              >
                {seriesData.map((point, idx) => {
                  const total = point.onlineSales + point.posSales + point.bulkAndGroupSales;
                  const heightPct = Math.max((total / maxBarTotal) * 100, 4);
                  const onlinePct = (point.onlineSales / Math.max(total, 1)) * 100;
                  const posPct = (point.posSales / Math.max(total, 1)) * 100;
                  const bulkPct = (point.bulkAndGroupSales / Math.max(total, 1)) * 100;
                  const isHovered = hoveredBarIdx === idx;

                  return (
                    <div
                      key={point.label}
                      onMouseEnter={() => setHoveredBarIdx(idx)}
                      onMouseLeave={() => setHoveredBarIdx(null)}
                      className="relative flex flex-col items-center justify-end h-full group"
                    >
                      {isHovered && (
                        <div className="absolute -top-2 z-20 -translate-y-full bg-slate-900 text-white rounded-lg px-3 py-2 text-[11px] shadow-lg whitespace-nowrap pointer-events-none">
                          <div className="font-semibold mb-1">{point.label} · {point.ordersCount} orders</div>
                          <div className="font-mono tabular-nums">Online: {formatINR(point.onlineSales)}</div>
                          <div className="font-mono tabular-nums">POS: {formatINR(point.posSales)}</div>
                          <div className="font-mono tabular-nums">Bulk/Group: {formatINR(point.bulkAndGroupSales)}</div>
                        </div>
                      )}
                      <span className="text-[11px] font-mono tabular-nums text-[var(--t-muted)] mb-1.5">
                        {formatCompactINR(total)}
                      </span>
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[44px] rounded-t-md overflow-hidden flex flex-col-reverse transition-opacity ${
                          hoveredBarIdx !== null && !isHovered ? 'opacity-65' : 'opacity-100'
                        }`}
                      >
                        <div style={{ height: `${onlinePct}%`, backgroundColor: 'var(--t-chart-1)' }} className="w-full" />
                        <div style={{ height: `${posPct}%`, backgroundColor: 'var(--t-chart-2)' }} className="w-full" />
                        <div style={{ height: `${bulkPct}%`, backgroundColor: 'var(--t-chart-3)' }} className="w-full" />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                className="grid gap-3 pt-2.5"
                style={{ gridTemplateColumns: `repeat(${seriesData.length}, minmax(0, 1fr))` }}
              >
                {seriesData.map((point) => (
                  <div key={point.label} className="text-center text-xs text-[var(--t-text-secondary)] truncate">
                    {point.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Category-wise Revenue Table */}
          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">
                Category-Wise Sales Mix
              </h2>
              <p className="text-xs text-[var(--t-muted)] mt-0.5">
                Online storefront vs POS counter split by product line
              </p>

              <div className="mt-6 space-y-5">
                {CATEGORY_REVENUE_BREAKDOWN.map((cat) => (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[var(--t-text)] truncate">
                        {cat.category}
                      </span>
                      <span className="text-xs font-mono tabular-nums font-medium text-[var(--t-text)] shrink-0">
                        {formatINR(cat.online + cat.pos)}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[var(--t-subtle)] rounded-full overflow-hidden flex">
                      <div
                        style={{ width: `${cat.sharePct}%`, backgroundColor: 'var(--t-chart-1)' }}
                        className="h-full"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--t-muted)] font-mono tabular-nums">
                      <span>Online {formatCompactINR(cat.online)} · POS {formatCompactINR(cat.pos)}</span>
                      <span>{cat.sharePct}% share</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--t-border)] flex items-center justify-between text-xs text-[var(--t-text-secondary)]">
              <span>Home Delivery vs Store Pickup</span>
              <span className="font-mono tabular-nums font-medium text-[var(--t-text)]">68% / 32%</span>
            </div>
          </div>
        </div>
      )}

      {/* Section 2: Financial & Tax Summary */}
      {activeReportTab === 'financial' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6">
            <h2 className="text-base font-semibold text-[var(--t-text)]">
              Collections by Payment Mode
            </h2>
            <p className="text-xs text-[var(--t-muted)] mt-0.5">
              Verified settlements across online gateways, POS counter, and split group orders
            </p>

            <div className="mt-5 divide-y divide-[var(--t-border)]">
              {Object.entries(ledgerMetrics.byMethod).map(([method, amount]) => {
                const pct = Math.round((amount / Math.max(ledgerMetrics.totalCollected, 1)) * 100);
                return (
                  <div key={method} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-[var(--t-text)]">{method}</div>
                      <div className="text-xs text-[var(--t-muted)] font-mono tabular-nums">
                        {pct}% of settled collections
                      </div>
                    </div>
                    <div className="text-sm font-semibold font-mono tabular-nums text-[var(--t-text)]">
                      {formatINR(amount)}
                    </div>
                  </div>
                );
              })}
              {Object.keys(ledgerMetrics.byMethod).length === 0 && (
                <div className="py-6 text-sm text-[var(--t-muted)]">No settled transactions yet.</div>
              )}
            </div>
          </div>

          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6">
            <h2 className="text-base font-semibold text-[var(--t-text)]">
              Tax, Discounts, Balances & Refunds
            </h2>
            <p className="text-xs text-[var(--t-muted)] mt-0.5">
              Audit-ready financial reconciliation from active ledger records
            </p>

            <div className="mt-5 divide-y divide-[var(--t-border)] text-sm">
              <div className="py-3 flex items-center justify-between">
                <span className="text-[var(--t-text-secondary)]">Gross Order Value (Excl. Cancelled)</span>
                <span className="font-mono tabular-nums font-medium text-[var(--t-text)]">
                  {formatINR(ledgerMetrics.totalBilled)}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[var(--t-text-secondary)]">Discounts & Bulk Concessions Applied</span>
                <span className="font-mono tabular-nums font-medium text-[var(--t-text)]">
                  − {formatINR(ledgerMetrics.totalDiscount)}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[var(--t-text-secondary)]">GST / Applicable Taxes Collected</span>
                <span className="font-mono tabular-nums font-medium text-[var(--t-text)]">
                  {formatINR(ledgerMetrics.totalTax)}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[var(--t-text-secondary)]">Advance & Full Payments Received</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                  {formatINR(ledgerMetrics.totalCollected)}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[var(--t-text-secondary)]">Outstanding Balance (Pre-Booking / Bulk / COD)</span>
                <span className="font-mono tabular-nums font-semibold text-amber-700">
                  {formatINR(ledgerMetrics.pendingBalance)}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[var(--t-text-secondary)]">Processed Refunds</span>
                <span className="font-mono tabular-nums font-medium text-rose-700">
                  {formatINR(ledgerMetrics.totalRefunded)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section 3: Products & Inventory Report */}
      {activeReportTab === 'products' && (
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
          <div className="p-6 border-b border-[var(--t-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">
                Best-Selling Products & Synchronized Stock
              </h2>
              <p className="text-xs text-[var(--t-muted)] mt-0.5">
                Shared online + POS counter inventory quantities and revenue ranking
              </p>
            </div>
            <span className="text-xs text-[var(--t-muted)] font-mono tabular-nums">
              {reportProducts.length} catalog SKUs
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--t-border)] bg-[var(--t-subtle)] text-xs font-medium text-[var(--t-text-secondary)]">
                  <th className="py-3 px-6">Product & SKU</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Units Sold</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-right">Rating</th>
                  <th className="py-3 px-4 text-right">Live Stock</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--t-border)] text-sm">
                {pagedReportProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-[var(--t-subtle)] transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={prod.imageUrl}
                          alt={prod.name}
                          fallbackType="product"
                          className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[var(--t-border)]"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-[var(--t-text)] truncate">{prod.name}</div>
                          <div className="text-xs font-mono text-[var(--t-muted)]">{prod.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[var(--t-text-secondary)] whitespace-nowrap">{prod.category}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--t-text)]">
                      {prod.unitsSold}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[var(--t-text)]">
                      {formatINR(prod.revenue)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--t-text-secondary)]">
                      {prod.avgRating.toFixed(1)} / 5
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[var(--t-text)]">
                      {prod.stockQty} units
                    </td>
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      {prod.availability === 'Available' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Available
                        </span>
                      )}
                      {prod.availability === 'Low Stock' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Low Stock
                        </span>
                      )}
                      {prod.availability === 'Pre-Booking Only' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--t-text-secondary)]">
                          <Clock className="w-3.5 h-3.5" />
                          Pre-Booking Only
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4">
            <PaginationBar
              page={safeProdPage}
              totalPages={prodTotalPages}
              totalItems={reportProducts.length}
              onPageChange={setProductPage}
            />
          </div>
        </div>
      )}

      {/* Section 4: Bulk & Group Order Reports */}
      {activeReportTab === 'bulk_group' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--t-text)]">Bulk Order & Quotation Report</h2>
                <p className="text-xs text-[var(--t-muted)] mt-0.5">
                  Corporate events, weddings, and wholesale quotation conversion
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-medium text-[var(--t-text-secondary)]">
                78% Quote Conversion
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Total Bulk Requests</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--t-text)]">18</div>
              </div>
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Confirmed Bulk Orders</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--t-text)]">14</div>
              </div>
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Bulk Revenue (MTD)</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--t-text)]">
                  {formatINR(132400)}
                </div>
              </div>
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Advance Collected (30%)</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-700">
                  {formatINR(39720)}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--t-text)]">Team & Group Order Report</h2>
                <p className="text-xs text-[var(--t-muted)] mt-0.5">
                  Multi-participant consolidated carts and split-payment settlements
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-medium text-[var(--t-text-secondary)]">
                Avg 6.4 Members / Group
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Active & Completed Groups</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--t-text)]">11</div>
              </div>
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Total Participants</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--t-text)]">71</div>
              </div>
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Group Order Revenue</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--t-text)]">
                  {formatINR(48960)}
                </div>
              </div>
              <div className="border-t border-[var(--t-border)] pt-3">
                <div className="text-xs text-[var(--t-muted)]">Split Payment Completion</div>
                <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-700">
                  96.5%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
