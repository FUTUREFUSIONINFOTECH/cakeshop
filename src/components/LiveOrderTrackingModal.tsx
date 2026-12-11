import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  ShieldCheck,
  Star,
  Store,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import {
  AccountPerspective,
  OrderLifecycleStatus,
  OrderRecord,
  ShopOwnerProfile,
} from '../types/cakeshop';
import { formatINR } from '../utils/formatters';

interface LiveOrderTrackingModalProps {
  order: OrderRecord | null;
  shopProfile: ShopOwnerProfile;
  perspective: AccountPerspective;
  contained?: boolean;
  onClose: () => void;
  onAdvanceStatus?: (orderNumber: string, nextStatus: OrderLifecycleStatus) => void;
  onRejectOrder?: (orderNumber: string, reason: string) => void;
}

const DELIVERY_STEPS: { status: OrderLifecycleStatus; label: string; detail: string }[] = [
  { status: 'Order Placed', label: 'Order Placed', detail: 'Sent to bakery order queue' },
  { status: 'Confirmed', label: 'Shop Confirmed', detail: 'Accepted by shopkeeper & slotted' },
  { status: 'Preparing', label: 'Fresh Baking & Packing', detail: 'Chilled packaging & ribbon finish' },
  { status: 'Out for Delivery', label: 'Out for Delivery', detail: 'Assigned delivery partner en route' },
  { status: 'Delivered', label: 'Delivered', detail: 'Handed over with OTP verification' },
];

const PICKUP_STEPS: { status: OrderLifecycleStatus; label: string; detail: string }[] = [
  { status: 'Order Placed', label: 'Order Placed', detail: 'Sent to bakery order queue' },
  { status: 'Confirmed', label: 'Shop Confirmed', detail: 'Accepted by shopkeeper & slotted' },
  { status: 'Preparing', label: 'Fresh Baking & Packing', detail: 'Chilled packaging in progress' },
  { status: 'Ready for Pickup', label: 'Ready at Counter', detail: 'Show pickup code at store desk' },
  { status: 'Completed', label: 'Picked Up', detail: 'Collected by customer' },
];

function getStepIndex(order: OrderRecord): number {
  if (order.status === 'Cancelled') return -1;
  if (order.fulfillmentType === 'Store Pickup') {
    if (order.status === 'Order Placed') return 0;
    if (order.status === 'Confirmed') return 1;
    if (order.status === 'Preparing') return 2;
    if (order.status === 'Ready for Pickup') return 3;
    return 4;
  }
  if (order.status === 'Order Placed') return 0;
  if (order.status === 'Confirmed') return 1;
  if (order.status === 'Preparing' || order.status === 'Ready for Pickup') return 2;
  if (order.status === 'Out for Delivery') return 3;
  return 4;
}

function getNextShopAction(
  order: OrderRecord
): { next: OrderLifecycleStatus; label: string } | null {
  switch (order.status) {
    case 'Order Placed':
      return { next: 'Confirmed', label: 'Accept & Confirm Order' };
    case 'Confirmed':
      return { next: 'Preparing', label: 'Start Preparing in Kitchen' };
    case 'Preparing':
      return order.fulfillmentType === 'Store Pickup'
        ? { next: 'Ready for Pickup', label: 'Mark Ready for Pickup' }
        : { next: 'Out for Delivery', label: 'Dispatch with Delivery Partner' };
    case 'Ready for Pickup':
      return order.fulfillmentType === 'Store Pickup'
        ? { next: 'Completed', label: 'Mark Picked Up (Complete)' }
        : { next: 'Out for Delivery', label: 'Dispatch with Delivery Partner' };
    case 'Out for Delivery':
      return { next: 'Delivered', label: 'Mark Delivered' };
    default:
      return null;
  }
}

export function LiveOrderTrackingModal({
  order,
  shopProfile,
  perspective,
  contained = false,
  onClose,
  onAdvanceStatus,
  onRejectOrder,
}: LiveOrderTrackingModalProps) {
  const [callToast, setCallToast] = useState<string | null>(null);
  const [ownerOtpInput, setOwnerOtpInput] = useState('');
  const [ownerOtpError, setOwnerOtpError] = useState<string | null>(null);

  if (!order) return null;

  const isPickup = order.fulfillmentType === 'Store Pickup';
  const isCounter = order.fulfillmentType === 'Counter Sale';
  const steps = isPickup ? PICKUP_STEPS : DELIVERY_STEPS;
  const activeStep = getStepIndex(order);
  const nextAction = getNextShopAction(order);

  const progressPct =
    order.status === 'Cancelled'
      ? 0
      : activeStep <= 0
        ? 15
        : activeStep === 1
          ? 38
          : activeStep === 2
            ? 62
            : activeStep === 3
              ? 84
              : 100;

  // Rider X/Y along SVG quadratic curve: M44 80 Q 160 16 276 80
  const t =
    order.status === 'Cancelled'
      ? 0.05
      : activeStep === 0
        ? 0.06
        : activeStep === 1
          ? 0.22
          : activeStep === 2
            ? 0.45
            : activeStep === 3
              ? 0.76
              : 1;
  const riderX = (1 - t) * (1 - t) * 44 + 2 * (1 - t) * t * 160 + t * t * 276;
  const riderY = (1 - t) * (1 - t) * 80 + 2 * (1 - t) * t * 16 + t * t * 80;

  const handoverOtp = order.handoverOtp || order.orderNumber.slice(-4);
  const pickupCode = order.pickupCode || `PICK-${order.orderNumber.slice(-4)}`;

  const timestampForStep = (st: OrderLifecycleStatus): string | undefined => {
    if (st === 'Order Placed') return order.orderDate;
    if (st === 'Confirmed') return order.shopConfirmedAt;
    if (st === 'Preparing') return order.preparingAt;
    if (st === 'Out for Delivery' || st === 'Ready for Pickup') return order.dispatchedAt;
    if (st === 'Delivered' || st === 'Completed') return order.deliveredAt;
    return undefined;
  };

  const triggerCallFeedback = (phone: string, who: string) => {
    setCallToast(`Connecting call to ${who} (${phone})...`);
    setTimeout(() => setCallToast(null), 2800);
  };

  return (
    <div
      className={`${
        contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
      } bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4`}
    >
      <div
        className={`w-full ${
          contained ? 'max-h-[96%]' : 'max-w-xl max-h-[92vh]'
        } bg-[var(--t-card)] border border-[var(--t-border)] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[var(--t-text)]`}
      >
        {/* Top Modal Bar */}
        <div className="px-4 py-3 border-b border-[var(--t-border)] flex items-center justify-between gap-3 shrink-0 bg-[var(--t-card)]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--t-muted)]">
              <span>{order.orderNumber}</span>
              <span>·</span>
              <span>{order.fulfillmentType}</span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--t-text)] truncate">
              {isPickup
                ? 'Store Pickup Status & Counter Code'
                : isCounter
                  ? 'Counter Order Summary'
                  : 'Live Order & Delivery Tracking'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close live tracking"
            className="p-1.5 rounded-lg text-[var(--t-muted)] hover:bg-[var(--t-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Upgraded Live Hero Banner + Segmented Progress */}
          {order.status !== 'Cancelled' ? (
            <div
              style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
              className="rounded-xl p-3.5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-[10px] uppercase tracking-wider opacity-85 font-semibold">
                    {order.status === 'Order Placed'
                      ? 'Awaiting Shop Confirmation'
                      : order.status === 'Out for Delivery'
                        ? 'Live Rider En Route'
                        : order.status === 'Ready for Pickup'
                          ? 'Ready at Bakery Counter'
                          : order.status}
                  </div>
                  <div className="text-base font-bold">
                    {order.status === 'Order Placed'
                      ? 'Confirming kitchen slot...'
                      : order.status === 'Confirmed'
                        ? 'Confirmed · Queued for Baking'
                        : order.status === 'Preparing'
                          ? 'Freshly Baking & Frosting'
                          : order.status === 'Out for Delivery'
                            ? `Arriving in ${order.deliveryEtaMins ?? 14} mins`
                            : order.status === 'Ready for Pickup'
                              ? 'Ready for Collection Today'
                              : 'Order Completed'}
                  </div>
                </div>

                {/* OTP / Pickup Code Chip */}
                {!isCounter && (
                  <div className="bg-black/20 border border-white/20 rounded-lg px-2.5 py-1.5 text-right shrink-0">
                    <div className="text-[9px] opacity-85 inline-flex items-center gap-1">
                      <KeyRound className="w-2.5 h-2.5" />
                      <span>{isPickup ? 'PICKUP CODE' : 'HANDOVER OTP'}</span>
                    </div>
                    <div className="font-mono text-sm font-bold tracking-wider">
                      {isPickup ? pickupCode : handoverOtp}
                    </div>
                  </div>
                )}
              </div>

              {/* Segmented Progress Bar */}
              <div className="space-y-1">
                <div className="grid grid-cols-5 gap-1">
                  {steps.map((s, idx) => (
                    <div
                      key={s.status}
                      className={`h-1.5 rounded-full transition-all ${
                        activeStep >= idx ? 'bg-white' : 'bg-white/25'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex justify-between text-[10px] opacity-85 font-mono">
                  <span>{progressPct}% complete</span>
                  <span>{order.scheduledDateTime}</span>
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                backgroundColor: 'var(--t-danger-bg)',
                borderColor: 'var(--t-danger-border)',
                color: 'var(--t-danger-text)',
              }}
              className="border rounded-xl p-3 flex items-start gap-2.5"
            >
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold">Order Cancelled / Declined</div>
                <div className="text-[11px] opacity-90">
                  {order.rejectionReason || 'Order declined by store. Any online payment has been marked Refunded.'}
                </div>
              </div>
            </div>
          )}

          {callToast && (
            <div
              style={{
                backgroundColor: 'var(--t-success-bg)',
                borderColor: 'var(--t-success-border)',
                color: 'var(--t-success-text)',
              }}
              className="border rounded-lg px-3 py-2 text-[11px] font-medium"
            >
              {callToast}
            </div>
          )}

          {/* Live Route Map for Home Delivery */}
          {!isPickup && !isCounter && (
            <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl overflow-hidden">
              <div className="relative h-40 w-full">
                <svg viewBox="0 0 320 128" className="w-full h-full">
                  <rect width="320" height="128" fill="var(--t-subtle)" />
                  {/* City Blocks & River Landmark */}
                  <rect x="18" y="16" width="54" height="32" rx="4" fill="var(--t-card)" opacity="0.65" />
                  <rect x="112" y="64" width="76" height="44" rx="4" fill="var(--t-card)" opacity="0.55" />
                  <rect x="232" y="18" width="66" height="34" rx="4" fill="var(--t-card)" opacity="0.65" />
                  <path
                    d="M0 32 H320 M0 74 H320 M0 108 H320 M76 0 V128 M160 0 V128 M245 0 V128"
                    stroke="var(--t-border)"
                    strokeWidth="1.2"
                    opacity="0.8"
                  />
                  {/* Route Base Track */}
                  <path
                    d="M44 80 Q 160 16 276 80"
                    fill="none"
                    stroke="var(--t-border)"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  {/* Route Live Dashed Line */}
                  <path
                    d="M44 80 Q 160 16 276 80"
                    fill="none"
                    stroke="var(--t-primary)"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />

                  {/* Bakery Pin */}
                  <circle cx="44" cy="80" r="10" fill="var(--t-card)" stroke="var(--t-primary)" strokeWidth="2.5" />
                  <circle cx="44" cy="80" r="3.5" fill="var(--t-primary)" />
                  <text x="44" y="103" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--t-text)">
                    Adyar Bakery
                  </text>

                  {/* Destination Pin */}
                  <circle cx="276" cy="80" r="10" fill="var(--t-card)" stroke="#059669" strokeWidth="2.5" />
                  <circle cx="276" cy="80" r="3.5" fill="#059669" />
                  <text x="276" y="103" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--t-text)">
                    Your Location
                  </text>

                  {/* Live Rider Marker */}
                  {order.status === 'Out for Delivery' && (
                    <circle
                      cx={riderX}
                      cy={riderY}
                      r="16"
                      fill="var(--t-primary)"
                      opacity="0.22"
                      className="animate-ping"
                    />
                  )}
                  <circle cx={riderX} cy={riderY} r="9" fill="var(--t-primary)" stroke="#ffffff" strokeWidth="2.5" />
                </svg>

                <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between text-[10px]">
                  <span className="px-2.5 py-1 rounded-md bg-[var(--t-card)]/95 border border-[var(--t-border)] font-medium text-[var(--t-text)] inline-flex items-center gap-1.5 shadow-xs">
                    <Navigation className="w-3 h-3 text-[var(--t-primary)]" />
                    {order.status === 'Out for Delivery'
                      ? `Live GPS · ${order.deliveryEtaMins ?? 14} mins away`
                      : order.status === 'Delivered' || order.status === 'Completed'
                        ? 'Delivered to Doorstep'
                        : 'Route Mapped · Adyar -> Destination'}
                  </span>
                  <span className="px-2 py-1 rounded-md bg-[var(--t-card)]/95 border border-[var(--t-border)] font-mono text-[var(--t-text)]">
                    4.2 km
                  </span>
                </div>
              </div>

              {/* Delivery Partner & Address Footer */}
              <div className="p-3.5 border-t border-[var(--t-border)] space-y-2.5 bg-[var(--t-card)]">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[var(--t-primary)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-[var(--t-muted)]">Delivery Destination</div>
                    <div className="font-medium text-[var(--t-text)]">
                      {order.deliveryAddress ||
                        'Flat 4B, Lotus Enclave, Lattice Bridge Road, Adyar, Chennai - 600020'}
                    </div>
                  </div>
                </div>

                {(order.status === 'Out for Delivery' ||
                  order.status === 'Delivered' ||
                  order.deliveryPartnerName) && (
                  <div className="pt-2.5 border-t border-[var(--t-border)] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[var(--t-primary-soft)] text-[var(--t-primary)] flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--t-text)] truncate flex items-center gap-1.5">
                          <span>{order.deliveryPartnerName || 'Senthil Kumar M.'}</span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-amber-600">
                            <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                            4.9
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-[var(--t-muted)] truncate">
                          {order.deliveryVehicle || 'TN 07 CK 4821'} · Chilled Cake Box
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        triggerCallFeedback(
                          order.deliveryPartnerPhone || '+91 99401 66712',
                          order.deliveryPartnerName || 'Senthil Kumar M.'
                        )
                      }
                      className="shrink-0 px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-subtle)] text-[11px] font-semibold text-[var(--t-primary)] inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call Rider</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Store Pickup Card */}
          {isPickup && (
            <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-[var(--t-primary)]" />
                  <span className="font-semibold text-[var(--t-text)]">{shopProfile.shopName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => triggerCallFeedback(shopProfile.ownerPhone, shopProfile.shopName)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--t-border)] bg-[var(--t-card)] text-[11px] font-medium text-[var(--t-primary)] cursor-pointer"
                >
                  <Phone className="w-3 h-3" />
                  <span>Call Store</span>
                </button>
              </div>
              <div className="text-[11px] text-[var(--t-text-secondary)]">
                {shopProfile.addressLine}, {shopProfile.city} - {shopProfile.pinCode}
              </div>
            </div>
          )}

          {/* 5-Step Lifecycle Timeline */}
          <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--t-text)] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--t-primary)]" />
                Live Order Confirmation & Progress
              </span>
              <span className="font-mono text-[11px] text-[var(--t-muted)]">
                {formatINR(order.totalAmount)} · {order.paymentStatus}
              </span>
            </div>

            <div className="space-y-3">
              {steps.map((step, idx) => {
                const isDone = activeStep >= idx && order.status !== 'Cancelled';
                const isCurrent = activeStep === idx && order.status !== 'Cancelled';
                const stamp = timestampForStep(step.status);
                return (
                  <div key={step.status} className="flex items-start gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2
                          className={`w-4 h-4 ${
                            isCurrent ? 'text-[var(--t-primary)]' : 'text-emerald-600'
                          }`}
                        />
                      ) : isCurrent ? (
                        <Clock className="w-4 h-4 text-[var(--t-primary)]" />
                      ) : (
                        <PackageCheck className="w-4 h-4 text-[var(--t-muted)] opacity-40" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                      <div>
                        <div
                          className={`font-semibold ${
                            isDone ? 'text-[var(--t-text)]' : 'text-[var(--t-muted)]'
                          }`}
                        >
                          {step.label}
                          {isCurrent && (
                            <span className="ml-2 text-[10px] font-medium text-[var(--t-primary)]">
                              · Current Stage
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--t-muted)]">{step.detail}</div>
                      </div>
                      {stamp && (
                        <span className="text-[10px] font-mono text-[var(--t-muted)] shrink-0">
                          {stamp}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Item Summary */}
          <div className="bg-[var(--t-subtle)] border border-[var(--t-border)] rounded-xl p-3 space-y-1">
            <div className="text-[10px] text-[var(--t-muted)]">Items & Cake Note</div>
            <div className="font-semibold text-[var(--t-text)]">{order.itemSummary}</div>
            {order.customizationSummary && (
              <div className="text-[11px] text-[var(--t-text-secondary)]">
                {order.customizationSummary}
              </div>
            )}
          </div>
        </div>

        {/* Shopkeeper Live Action Footer */}
        {perspective === 'owner' && onAdvanceStatus && order.status !== 'Cancelled' && (
          <div className="px-4 py-3 border-t border-[var(--t-border)] bg-[var(--t-subtle)] space-y-2 shrink-0">
            {order.status === 'Out for Delivery' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const entered = ownerOtpInput.trim();
                  if (entered !== handoverOtp) {
                    setOwnerOtpError(
                      `Incorrect Handover OTP. Ask customer for the 4-digit OTP shown on Customer App (${order.orderNumber}).`
                    );
                    return;
                  }
                  setOwnerOtpError(null);
                  setOwnerOtpInput('');
                  onAdvanceStatus(order.orderNumber, 'Delivered');
                }}
                className="space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--t-text)]">
                    <KeyRound className="w-3.5 h-3.5 text-[var(--t-primary)]" />
                    <span>Customer Handover OTP Required:</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={ownerOtpInput}
                    onChange={(e) => {
                      setOwnerOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setOwnerOtpError(null);
                    }}
                    placeholder="4-digit OTP"
                    className="w-28 px-2.5 py-1.5 text-center font-mono text-xs font-bold tracking-widest rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
                    className="ml-auto px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Verify OTP & Mark Delivered
                  </button>
                </div>
                {ownerOtpError && (
                  <div style={{ color: 'var(--t-danger-text)' }} className="text-[11px] font-medium">
                    {ownerOtpError}
                  </div>
                )}
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {order.status === 'Order Placed' && onRejectOrder && (
                  <button
                    type="button"
                    onClick={() =>
                      onRejectOrder(order.orderNumber, 'Slot unavailable at requested time')
                    }
                    style={{
                      backgroundColor: 'var(--t-danger-bg)',
                      borderColor: 'var(--t-danger-border)',
                      color: 'var(--t-danger-text)',
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-medium border hover:opacity-90 cursor-pointer"
                  >
                    Decline Order
                  </button>
                )}
                {nextAction ? (
                  <button
                    type="button"
                    onClick={() => onAdvanceStatus(order.orderNumber, nextAction.next)}
                    style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
                    className="ml-auto px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    {nextAction.label}
                  </button>
                ) : (
                  <span
                    style={{ color: 'var(--t-success-text)' }}
                    className="ml-auto text-xs font-semibold"
                  >
                    Order Fulfilled & Closed
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
