import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Navigation,
  PackageCheck,
  Store,
  XCircle,
} from 'lucide-react';
import {
  AccountPerspective,
  OrderLifecycleStatus,
  OrderRecord,
  OrderType,
  ShopOwnerProfile,
} from '../types/cakeshop';
import { formatINR } from '../utils/formatters';
import { PaginationBar } from './PaginationBar';
import { LiveOrderTrackingModal } from './LiveOrderTrackingModal';
import { INITIAL_SHOP_PROFILE } from '../data/mockData';

interface OrdersViewProps {
  perspective: AccountPerspective;
  orders: OrderRecord[];
  shopProfile?: ShopOwnerProfile;
  contained?: boolean;
  onInspectPayment: (paymentId: string) => void;
  onAdvanceOrderStatus?: (orderNumber: string, nextStatus: OrderLifecycleStatus) => void;
  onRejectOrder?: (orderNumber: string, reason: string) => void;
}

const ORDER_FILTERS: ('All' | OrderType)[] = [
  'All',
  'Immediate',
  'Advance Pre-Booking',
  'Bulk Order',
  'Group Order',
  'POS Counter',
];

function getNextStepButton(order: OrderRecord): {
  next: OrderLifecycleStatus;
  label: string;
} | null {
  switch (order.status) {
    case 'Order Placed':
      return { next: 'Confirmed', label: 'Accept & Confirm' };
    case 'Confirmed':
      return { next: 'Preparing', label: 'Start Preparing' };
    case 'Preparing':
      return order.fulfillmentType === 'Store Pickup'
        ? { next: 'Ready for Pickup', label: 'Ready for Pickup' }
        : { next: 'Out for Delivery', label: 'Dispatch Delivery' };
    case 'Ready for Pickup':
      return order.fulfillmentType === 'Store Pickup'
        ? { next: 'Completed', label: 'Mark Picked Up' }
        : { next: 'Out for Delivery', label: 'Dispatch Delivery' };
    case 'Out for Delivery':
      return { next: 'Delivered', label: 'Mark Delivered' };
    default:
      return null;
  }
}

export function OrdersView({
  perspective,
  orders,
  shopProfile = INITIAL_SHOP_PROFILE,
  contained = false,
  onInspectPayment,
  onAdvanceOrderStatus,
  onRejectOrder,
}: OrdersViewProps) {
  const [typeFilter, setTypeFilter] = useState<'All' | OrderType>('All');
  const [page, setPage] = useState(1);
  const [trackingOrderNum, setTrackingOrderNum] = useState<string | null>(null);

  const scopedOrders = useMemo(() => {
    const base =
      perspective === 'owner'
        ? orders
        : orders.filter((o) => o.customerName.includes('Keerthana'));
    if (typeFilter === 'All') return base;
    return base.filter((o) => o.orderType === typeFilter);
  }, [orders, perspective, typeFilter]);

  const waitingConfirmationCount = useMemo(
    () => scopedOrders.filter((o) => o.status === 'Order Placed').length,
    [scopedOrders]
  );

  const trackedOrder = useMemo(
    () => (trackingOrderNum ? orders.find((o) => o.orderNumber === trackingOrderNum) ?? null : null),
    [orders, trackingOrderNum]
  );

  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(scopedOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedOrders = scopedOrders.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--t-border)] pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--t-muted)]">
            {perspective === 'owner'
              ? 'Confirm New Customer Orders, Initiate Kitchen Prep & Dispatch Live Delivery'
              : 'Live Order Confirmation, Home Delivery GPS Tracking & Store Pickup Codes'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--t-text)]">
            Orders & Live Tracking
          </h1>
        </div>
        <div className="text-xs font-mono tabular-nums text-[var(--t-muted)]">
          Showing {scopedOrders.length} orders
          {waitingConfirmationCount > 0 && ` · ${waitingConfirmationCount} awaiting confirmation`}
        </div>
      </div>

      {/* Shopkeeper Pending Confirmation Alert */}
      {waitingConfirmationCount > 0 && (
        <div
          style={{
            backgroundColor: 'var(--t-warning-bg)',
            borderColor: 'var(--t-warning-border)',
            color: 'var(--t-warning-text)',
          }}
          className="border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              <span className="font-semibold">
                {waitingConfirmationCount} new {waitingConfirmationCount === 1 ? 'order' : 'orders'}
              </span>{' '}
              {perspective === 'owner'
                ? 'waiting for your confirmation to initiate kitchen prep.'
                : 'waiting for shopkeeper confirmation.'}
            </span>
          </div>
          {perspective === 'owner' && (
            <span className="font-mono text-[11px] opacity-90">
              Click Accept & Confirm below to initiate
            </span>
          )}
        </div>
      )}

      {/* Type Filter Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {ORDER_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => {
              setTypeFilter(f);
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              typeFilter === f
                ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                : 'bg-[var(--t-card)] border border-[var(--t-border)] text-[var(--t-text-secondary)] hover:text-[var(--t-text)]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {pagedOrders.map((order) => {
          const nextStep = getNextStepButton(order);
          const isAwaiting = order.status === 'Order Placed';
          const isCancelled = order.status === 'Cancelled';
          const isDeliveryLive = order.status === 'Out for Delivery';

          return (
            <div
              key={order.orderNumber}
              className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    <span className="font-mono font-semibold text-[var(--t-text)]">
                      {order.orderNumber}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-medium text-[var(--t-primary)]">{order.orderType}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-[var(--t-text-secondary)]">{order.fulfillmentType}</span>
                    {order.pickupCode && order.fulfillmentType === 'Store Pickup' && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono font-semibold text-[var(--t-text)]">
                          Pickup {order.pickupCode}
                        </span>
                      </>
                    )}
                    {order.quotationNumber && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono text-[var(--t-text-secondary)]">
                          Quote {order.quotationNumber}
                        </span>
                      </>
                    )}
                    {order.groupCode && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono text-[var(--t-text-secondary)]">
                          Group {order.groupCode} ({order.participantCount} members)
                        </span>
                      </>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-[var(--t-text)]">
                    {order.itemSummary}
                  </div>

                  {order.customizationSummary && (
                    <div className="text-xs text-[var(--t-text-secondary)]">
                      Customization: {order.customizationSummary}
                    </div>
                  )}

                  <div className="text-xs text-[var(--t-muted)] font-mono">
                    Ordered {order.orderDate} · Scheduled {order.scheduledDateTime}
                    {perspective === 'owner' ? ` · ${order.customerName}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 lg:shrink-0 border-t lg:border-t-0 border-[var(--t-border)] pt-4 lg:pt-0">
                  <div className="text-left lg:text-right">
                    <div className="text-xs text-[var(--t-muted)]">Order Lifecycle</div>
                    <div className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--t-text)]">
                      {order.status === 'Completed' || order.status === 'Delivered' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      ) : isCancelled ? (
                        <XCircle className="w-3.5 h-3.5 text-rose-700" />
                      ) : isAwaiting || order.status === 'Confirmed' || order.status === 'Preparing' ? (
                        <Clock className="w-3.5 h-3.5 text-amber-700" />
                      ) : (
                        <PackageCheck className="w-3.5 h-3.5 text-[var(--t-primary)]" />
                      )}
                      <span>
                        {isAwaiting ? 'Waiting Confirmation' : order.status}
                      </span>
                    </div>
                  </div>

                  <div className="text-left lg:text-right">
                    <div className="text-xs text-[var(--t-muted)]">Total / Balance</div>
                    <div className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-[var(--t-text)]">
                      {formatINR(order.totalAmount)}
                      {order.remainingBalance > 0 && (
                        <span className="text-xs font-medium text-amber-700 ml-2">
                          (Due {formatINR(order.remainingBalance)})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {order.fulfillmentType !== 'Counter Sale' && !isCancelled && (
                <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg px-3.5 py-2.5 space-y-1.5">
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      'Order Placed',
                      'Confirmed',
                      'Preparing',
                      order.fulfillmentType === 'Store Pickup' ? 'Ready for Pickup' : 'Out for Delivery',
                      order.fulfillmentType === 'Store Pickup' ? 'Completed' : 'Delivered',
                    ].map((stage, idx) => {
                      const stageRank =
                        order.status === 'Order Placed'
                          ? 0
                          : order.status === 'Confirmed'
                            ? 1
                            : order.status === 'Preparing'
                              ? 2
                              : order.status === 'Out for Delivery' || order.status === 'Ready for Pickup'
                                ? 3
                                : 4;
                      const filled = idx <= stageRank;
                      return (
                        <div key={stage} className="space-y-1">
                          <div
                            style={filled ? { backgroundColor: 'var(--t-primary)' } : undefined}
                            className={`h-1.5 rounded-full ${filled ? '' : 'bg-[var(--t-subtle)]'}`}
                          />
                          <div
                            className={`text-[10px] truncate ${
                              filled
                                ? 'font-medium text-[var(--t-text)]'
                                : 'text-[var(--t-muted)]'
                            }`}
                          >
                            {stage}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Bar: Live Tracking + Shopkeeper Initiation + Receipt */}
              <div className="border-t border-[var(--t-border)] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-[11px] text-[var(--t-muted)]">
                  {isDeliveryLive && order.deliveryPartnerName ? (
                    <span className="text-emerald-700 font-medium">
                      Live Rider: {order.deliveryPartnerName} ({order.deliveryVehicle}) · ETA {order.deliveryEtaMins ?? 14} mins
                      {perspective === 'customer'
                        ? ` · Handover OTP: ${order.handoverOtp || order.orderNumber.slice(-4)} (Share on arrival)`
                        : ' · Verify Customer OTP to complete delivery'}
                    </span>
                  ) : isAwaiting ? (
                    <span className="text-amber-700 font-medium">
                      Awaiting Shopkeeper Confirmation
                    </span>
                  ) : order.shopConfirmedAt && !isCancelled ? (
                    <span>
                      Shop Confirmed ✓ ({order.shopConfirmedAt})
                      {perspective === 'customer' &&
                        order.fulfillmentType === 'Home Delivery' &&
                        order.status !== 'Delivered' &&
                        order.status !== 'Completed' &&
                        ` · Handover OTP: ${order.handoverOtp || order.orderNumber.slice(-4)}`}
                    </span>
                  ) : order.rejectionReason ? (
                    <span className="text-rose-700">{order.rejectionReason}</span>
                  ) : (
                    <span>Payment: {order.paymentStatus}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {order.fulfillmentType !== 'Counter Sale' && (
                    <button
                      type="button"
                      onClick={() => setTrackingOrderNum(order.orderNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--t-primary)] bg-[var(--t-primary-soft)] rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      {order.fulfillmentType === 'Store Pickup' ? (
                        <Store className="w-3.5 h-3.5" />
                      ) : (
                        <Navigation className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {order.fulfillmentType === 'Store Pickup'
                          ? 'Pickup Status'
                          : 'Live Track Order'}
                      </span>
                    </button>
                  )}

                  {perspective === 'owner' && onAdvanceOrderStatus && nextStep && (
                    <>
                      {isAwaiting && onRejectOrder && (
                        <button
                          type="button"
                          onClick={() =>
                            onRejectOrder(order.orderNumber, 'Slot full for requested delivery window')
                          }
                          style={{
                            backgroundColor: 'var(--t-danger-bg)',
                            borderColor: 'var(--t-danger-border)',
                            color: 'var(--t-danger-text)',
                          }}
                          className="px-3 py-1.5 text-xs font-medium border rounded-lg hover:opacity-90 cursor-pointer"
                        >
                          Decline
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (nextStep.next === 'Delivered') {
                            setTrackingOrderNum(order.orderNumber);
                          } else {
                            onAdvanceOrderStatus(order.orderNumber, nextStep.next);
                          }
                        }}
                        style={{
                          backgroundColor: 'var(--t-primary)',
                          color: 'var(--t-primary-text)',
                        }}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg hover:opacity-95 cursor-pointer"
                      >
                        {nextStep.next === 'Delivered' ? 'Verify OTP & Deliver' : nextStep.label}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onInspectPayment(order.paymentId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--t-text)] bg-[var(--t-subtle)] rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Receipt</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <PaginationBar
        page={safePage}
        totalPages={totalPages}
        totalItems={scopedOrders.length}
        onPageChange={setPage}
      />

      <LiveOrderTrackingModal
        order={trackedOrder}
        shopProfile={shopProfile}
        perspective={perspective}
        contained={contained}
        onClose={() => setTrackingOrderNum(null)}
        onAdvanceStatus={onAdvanceOrderStatus}
        onRejectOrder={onRejectOrder}
      />
    </div>
  );
}
