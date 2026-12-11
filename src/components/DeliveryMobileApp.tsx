import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  Package,
  Phone,
  ShieldCheck,
  Truck,
  User,
} from 'lucide-react';
import {
  OrderLifecycleStatus,
  OrderRecord,
  ShopOwnerProfile,
} from '../types/cakeshop';
import { formatINR } from '../utils/formatters';
import { PaginationBar } from './PaginationBar';
import { DemoLoginScreen } from './DemoLoginScreen';

interface DeliveryMobileAppProps {
  shopProfile: ShopOwnerProfile;
  orders: OrderRecord[];
  isLoggedIn?: boolean;
  onLoginChange?: (loggedIn: boolean) => void;
  onAdvanceOrderStatus: (orderNumber: string, nextStatus: OrderLifecycleStatus) => void;
  onVerifyHandoverOtpDelivery: (
    orderNumber: string,
    enteredOtp: string,
    collectCodBalance: boolean
  ) => { ok: boolean; error?: string };
  onUpdateDeliveryEta?: (orderNumber: string, etaMins: number) => void;
}

type DeliveryTab = 'active' | 'history' | 'profile';

export function DeliveryMobileApp({
  shopProfile,
  orders,
  isLoggedIn = true,
  onLoginChange,
  onAdvanceOrderStatus,
  onVerifyHandoverOtpDelivery,
  onUpdateDeliveryEta,
}: DeliveryMobileAppProps) {
  const [tab, setTab] = useState<DeliveryTab>('active');
  const [onDuty, setOnDuty] = useState(true);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [codChecked, setCodChecked] = useState<Record<string, boolean>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string>>({});
  const [bannerToast, setBannerToast] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState(1);

  const riderStaff = useMemo(
    () =>
      shopProfile.staffMembers.find((s) => s.role === 'Delivery Person') ?? {
        id: 'STF-05',
        name: 'Senthil Kumar M.',
        role: 'Delivery Person' as const,
        phone: '+91 99401 66712',
        shift: '10:00 AM – 09:00 PM',
        assignedWork: 'Chilled doorstep cake delivery, customer OTP handover & COD collection.',
        status: 'Active' as const,
      },
    [shopProfile.staffMembers]
  );

  const deliveryOrders = useMemo(
    () => orders.filter((o) => o.fulfillmentType === 'Home Delivery' && o.status !== 'Cancelled'),
    [orders]
  );

  const enRouteOrders = useMemo(
    () => deliveryOrders.filter((o) => o.status === 'Out for Delivery'),
    [deliveryOrders]
  );

  const bakeryQueueOrders = useMemo(
    () =>
      deliveryOrders.filter(
        (o) =>
          o.status === 'Order Placed' ||
          o.status === 'Confirmed' ||
          o.status === 'Preparing' ||
          o.status === 'Ready for Pickup'
      ),
    [deliveryOrders]
  );

  const deliveredHistory = useMemo(
    () => deliveryOrders.filter((o) => o.status === 'Delivered' || o.status === 'Completed'),
    [deliveryOrders]
  );

  const historyPageSize = 4;
  const historyTotalPages = Math.max(1, Math.ceil(deliveredHistory.length / historyPageSize));
  const safeHistoryPage = Math.min(historyPage, historyTotalPages);
  const pagedHistory = deliveredHistory.slice(
    (safeHistoryPage - 1) * historyPageSize,
    safeHistoryPage * historyPageSize
  );

  const showToast = (msg: string) => {
    setBannerToast(msg);
    setTimeout(() => setBannerToast(null), 3200);
  };

  const handleOtpSubmit = (e: React.FormEvent, ord: OrderRecord) => {
    e.preventDefault();
    const entered = (otpInputs[ord.orderNumber] || '').trim();
    const hasCodDue = ord.remainingBalance > 0;
    const isCodCollected = codChecked[ord.orderNumber] ?? true;

    if (entered.length !== 4) {
      setOtpErrors((prev) => ({
        ...prev,
        [ord.orderNumber]: 'Enter the 4-digit Handover OTP given by the customer.',
      }));
      return;
    }

    if (hasCodDue && !isCodCollected) {
      setOtpErrors((prev) => ({
        ...prev,
        [ord.orderNumber]: `Confirm cash collection of ${formatINR(ord.remainingBalance)} before handover.`,
      }));
      return;
    }

    const res = onVerifyHandoverOtpDelivery(ord.orderNumber, entered, isCodCollected);
    if (!res.ok) {
      setOtpErrors((prev) => ({
        ...prev,
        [ord.orderNumber]:
          res.error || 'Incorrect Handover OTP. Order remains Out for Delivery.',
      }));
      return;
    }

    setOtpErrors((prev) => {
      const next = { ...prev };
      delete next[ord.orderNumber];
      return next;
    });
    setOtpInputs((prev) => {
      const next = { ...prev };
      delete next[ord.orderNumber];
      return next;
    });
    showToast(`OTP Verified! ${ord.orderNumber} marked Delivered across all apps.`);
  };

  if (!isLoggedIn) {
    return (
      <DemoLoginScreen
        role="delivery"
        shopName={shopProfile.shopName}
        compact
        defaultIdentifier={riderStaff.phone}
        defaultDisplayName={riderStaff.name.split(' ')[0]}
        onLoginSuccess={() => onLoginChange?.(true)}
      />
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col relative">
      {/* Compact Rider App Header */}
      <div className="shrink-0 px-4 py-3 bg-[var(--t-card)] border-b border-[var(--t-border)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] text-[var(--t-muted)] truncate">
            Delivery Partner · {riderStaff.id}
          </div>
          <div className="text-sm font-semibold text-[var(--t-text)] truncate">
            {riderStaff.name}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setOnDuty((v) => !v)}
            style={
              onDuty
                ? {
                    backgroundColor: 'var(--t-success-bg)',
                    borderColor: 'var(--t-success-border)',
                    color: 'var(--t-success-text)',
                  }
                : {
                    backgroundColor: 'var(--t-subtle)',
                    borderColor: 'var(--t-border)',
                    color: 'var(--t-muted)',
                  }
            }
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer"
          >
            {onDuty ? 'On Duty' : 'Offline'}
          </button>
          {onLoginChange && (
            <button
              type="button"
              onClick={() => onLoginChange(false)}
              title="Sign Out Rider"
              className="p-2 rounded-lg text-[var(--t-muted)] hover:text-[var(--t-primary)] hover:bg-[var(--t-subtle)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {bannerToast && (
          <div
            style={{
              backgroundColor: 'var(--t-success-bg)',
              borderColor: 'var(--t-success-border)',
              color: 'var(--t-success-text)',
            }}
            className="border rounded-xl p-3 text-xs font-medium flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{bannerToast}</span>
          </div>
        )}

        {tab === 'active' && (
          <div className="space-y-4">
            {/* Compact KPI Row */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-2.5">
                <div className="text-[10px] text-[var(--t-muted)]">En Route</div>
                <div className="text-lg font-mono font-bold tabular-nums text-[var(--t-primary)]">
                  {enRouteOrders.length}
                </div>
              </div>
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-2.5">
                <div className="text-[10px] text-[var(--t-muted)]">At Bakery</div>
                <div
                  style={{ color: 'var(--t-warning-text)' }}
                  className="text-lg font-mono font-bold tabular-nums"
                >
                  {bakeryQueueOrders.length}
                </div>
              </div>
              <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-2.5">
                <div className="text-[10px] text-[var(--t-muted)]">Delivered</div>
                <div
                  style={{ color: 'var(--t-success-text)' }}
                  className="text-lg font-mono font-bold tabular-nums"
                >
                  {deliveredHistory.length}
                </div>
              </div>
            </div>

            {/* 1. Out for Delivery — Customer Handover OTP Verification Required */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--t-text)]">
                  Active Doorstep Drop ({enRouteOrders.length})
                </h2>
                <span className="text-[10px] text-[var(--t-muted)]">Customer OTP Required</span>
              </div>

              {enRouteOrders.length === 0 ? (
                <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 text-center text-xs text-[var(--t-muted)]">
                  No active drops on the road. Pick up a prepared order below to start delivery.
                </div>
              ) : (
                enRouteOrders.map((ord) => {
                  const hasCodDue = ord.remainingBalance > 0;
                  const isCodChecked = codChecked[ord.orderNumber] ?? true;
                  const otpVal = otpInputs[ord.orderNumber] ?? '';
                  const errMsg = otpErrors[ord.orderNumber];

                  return (
                    <div
                      key={ord.orderNumber}
                      className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-2xl p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono text-[var(--t-muted)]">
                            {ord.orderNumber} · {ord.orderType}
                          </div>
                          <div className="text-sm font-semibold text-[var(--t-text)]">
                            {ord.customerName}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            showToast(`Calling ${ord.customerName} (${ord.customerPhone})...`)
                          }
                          className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[var(--t-primary-soft)] text-[var(--t-primary)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Call</span>
                        </button>
                      </div>

                      <div className="text-xs text-[var(--t-text-secondary)] flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--t-primary)] shrink-0 mt-0.5" />
                        <span>
                          {ord.deliveryAddress ||
                            'No. 14, 3rd Crescent Park Road, Adyar, Chennai - 600020'}
                        </span>
                      </div>

                      <div className="text-[11px] text-[var(--t-text)] bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg p-2.5 space-y-1">
                        <div className="font-medium">{ord.itemSummary}</div>
                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--t-border)]">
                          <span className="text-[var(--t-muted)]">Payment</span>
                          {hasCodDue ? (
                            <span
                              style={{ color: 'var(--t-warning-text)' }}
                              className="font-mono font-bold tabular-nums"
                            >
                              Collect COD: {formatINR(ord.remainingBalance)}
                            </span>
                          ) : (
                            <span
                              style={{ color: 'var(--t-success-text)' }}
                              className="font-semibold tabular-nums"
                            >
                              Prepaid · {formatINR(ord.totalAmount)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Live ETA Control */}
                      {onUpdateDeliveryEta && (
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-[var(--t-muted)]">
                            <Navigation className="w-3 h-3 text-[var(--t-primary)]" />
                            ETA: <strong className="font-mono text-[var(--t-text)]">{ord.deliveryEtaMins ?? 14} min</strong>
                          </span>
                          <div className="inline-flex items-center gap-1">
                            {[5, 10, 15].map((mins) => (
                              <button
                                key={mins}
                                type="button"
                                onClick={() => onUpdateDeliveryEta(ord.orderNumber, mins)}
                                className={`px-2 py-1 rounded border text-[10px] font-mono cursor-pointer ${
                                  (ord.deliveryEtaMins ?? 14) === mins
                                    ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)] border-[var(--t-primary)]'
                                    : 'bg-[var(--t-bg)] border-[var(--t-border)] text-[var(--t-text-secondary)]'
                                }`}
                              >
                                {mins}m
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Mandatory Customer Handover OTP Verification Box */}
                      <form
                        onSubmit={(e) => handleOtpSubmit(e, ord)}
                        className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--t-text)]">
                            <KeyRound className="w-3.5 h-3.5 text-[var(--t-primary)]" />
                            <span>Customer Handover OTP</span>
                          </span>
                          <span className="text-[10px] text-[var(--t-muted)]">
                            Required to deliver
                          </span>
                        </div>

                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={otpVal}
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setOtpInputs((prev) => ({ ...prev, [ord.orderNumber]: cleaned }));
                            if (errMsg) {
                              setOtpErrors((prev) => {
                                const copy = { ...prev };
                                delete copy[ord.orderNumber];
                                return copy;
                              });
                            }
                          }}
                          placeholder="Enter 4-digit OTP"
                          className="w-full min-h-[44px] px-3 py-2 text-center font-mono text-base font-bold tracking-[0.45em] rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)] focus:outline-none focus:border-[var(--t-primary)]"
                        />

                        {hasCodDue && (
                          <label className="flex items-center gap-2 text-[11px] text-[var(--t-text)] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isCodChecked}
                              onChange={(e) =>
                                setCodChecked((prev) => ({
                                  ...prev,
                                  [ord.orderNumber]: e.target.checked,
                                }))
                              }
                            />
                            <span>
                              Collected {formatINR(ord.remainingBalance)} COD / balance from customer
                            </span>
                          </label>
                        )}

                        {errMsg && (
                          <div
                            style={{
                              backgroundColor: 'var(--t-danger-bg)',
                              borderColor: 'var(--t-danger-border)',
                              color: 'var(--t-danger-text)',
                            }}
                            className="flex items-start gap-1.5 text-[11px] font-medium border rounded-lg p-2"
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{errMsg}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          style={{
                            backgroundColor: 'var(--t-primary)',
                            color: 'var(--t-primary-text)',
                          }}
                          className="w-full min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verify OTP & Mark Delivered</span>
                        </button>
                      </form>
                    </div>
                  );
                })
              )}
            </div>

            {/* 2. Bakery Pickup / Preparing Queue */}
            {bakeryQueueOrders.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="text-xs font-semibold text-[var(--t-text)]">
                  Bakery Pickup Queue ({bakeryQueueOrders.length})
                </h2>

                {bakeryQueueOrders.map((ord) => {
                  const readyForRider =
                    ord.status === 'Preparing' || ord.status === 'Ready for Pickup';
                  return (
                    <div
                      key={ord.orderNumber}
                      className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono font-semibold text-[var(--t-text)]">
                          {ord.orderNumber}
                        </span>
                        <span className="font-medium text-amber-600">
                          {ord.status === 'Order Placed' ? 'Awaiting Shop Confirm' : ord.status}
                        </span>
                      </div>
                      <div className="font-medium text-[var(--t-text)] line-clamp-1">
                        {ord.itemSummary}
                      </div>
                      <div className="text-[11px] text-[var(--t-muted)] flex items-start gap-1">
                        <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">
                          {ord.deliveryAddress || 'Adyar / Guindy Drop Zone'}
                        </span>
                      </div>
                      <div className="pt-1 flex items-center justify-between border-t border-[var(--t-border)]">
                        <span className="text-[10px] font-mono text-[var(--t-muted)]">
                          {ord.scheduledDateTime}
                        </span>
                        {readyForRider ? (
                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStatus(ord.orderNumber, 'Out for Delivery')}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Truck className="w-3 h-3" />
                            <span>Pick Up & Dispatch</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--t-muted)]">
                            <Clock className="w-3 h-3" />
                            <span>Baking at store</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--t-text)]">Completed Deliveries</h2>
              <p className="text-[11px] text-[var(--t-muted)]">
                OTP-verified doorstep handovers & settled payments
              </p>
            </div>

            {pagedHistory.map((ord) => (
              <div
                key={ord.orderNumber}
                className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[var(--t-text)]">
                    {ord.orderNumber}
                  </span>
                  <span
                    style={{ color: 'var(--t-success-text)' }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    OTP Verified
                  </span>
                </div>
                <div className="font-medium text-[var(--t-text)]">{ord.customerName}</div>
                <div className="text-[11px] text-[var(--t-muted)] line-clamp-1">
                  {ord.itemSummary}
                </div>
                <div className="flex items-center justify-between border-t border-[var(--t-border)] pt-2 text-[11px]">
                  <span className="font-mono text-[var(--t-muted)]">
                    {ord.deliveredAt || ord.scheduledDateTime}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[var(--t-text)]">
                    {formatINR(ord.totalAmount)} · {ord.paymentStatus}
                  </span>
                </div>
              </div>
            ))}

            <PaginationBar
              compact
              page={safeHistoryPage}
              totalPages={historyTotalPages}
              onPageChange={setHistoryPage}
            />
          </div>
        )}

        {tab === 'profile' && (
          <div className="space-y-4 text-xs">
            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: 'var(--t-primary-soft)', color: 'var(--t-primary)' }}
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                >
                  <Truck className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--t-text)] truncate">
                    {riderStaff.name}
                  </div>
                  <div className="text-[11px] text-[var(--t-primary)] font-medium">
                    {riderStaff.role} · {riderStaff.status}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--t-muted)]">
                    {riderStaff.phone}
                  </div>
                </div>
              </div>

              <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg p-2.5 space-y-1">
                <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--t-muted)]">
                  <Briefcase className="w-3 h-3" />
                  <span>Assigned Work</span>
                </div>
                <div className="text-[11px] text-[var(--t-text)]">
                  {riderStaff.assignedWork || 'Doorstep chilled cake delivery & OTP verification.'}
                </div>
              </div>
            </div>

            <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4 space-y-2">
              <div className="font-semibold text-[var(--t-text)]">Vehicle & Hub Details</div>
              <div className="flex justify-between">
                <span className="text-[var(--t-muted)]">Dispatch Hub</span>
                <span className="font-medium text-[var(--t-text)]">{shopProfile.shopName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--t-muted)]">Vehicle Number</span>
                <span className="font-mono text-[var(--t-text)]">TN 07 CK 4821</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--t-muted)]">Shift Timings</span>
                <span className="font-mono text-[var(--t-text)]">
                  {riderStaff.shift || '10:00 AM – 09:00 PM'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--t-muted)]">Completed Drops</span>
                <span
                  style={{ color: 'var(--t-success-text)' }}
                  className="font-mono tabular-nums font-semibold"
                >
                  {deliveredHistory.length} orders
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Thumb Navigation */}
      <nav
        className="shrink-0 h-15 px-2 bg-[var(--t-card)] border-t border-[var(--t-border)] grid grid-cols-3 items-center"
        aria-label="Delivery mobile navigation"
      >
        {(
          [
            {
              id: 'active',
              label:
                enRouteOrders.length > 0 ? `Drops (${enRouteOrders.length})` : 'Deliveries',
              icon: Package,
            },
            { id: 'history', label: 'History', icon: CheckCircle2 },
            { id: 'profile', label: 'Rider Info', icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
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
    </div>
  );
}
