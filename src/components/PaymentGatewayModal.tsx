import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import { PaymentMethod } from '../types/cakeshop';
import { formatINR } from '../utils/formatters';

interface PaymentGatewayModalProps {
  isOpen: boolean;
  contained?: boolean;
  amount: number;
  orderSummary: string;
  customerName: string;
  customerPhone: string;
  shopName: string;
  initialMethod?: PaymentMethod;
  allowCod?: boolean;
  onClose: () => void;
  onPaymentSuccess: (result: {
    method: PaymentMethod;
    gatewayRef: string;
    paidAt: string;
  }) => void;
}

type GatewayStage = 'select' | 'authorizing' | 'success';

const GATEWAY_METHODS: {
  id: PaymentMethod;
  label: string;
  subtitle: string;
  icon: typeof Smartphone;
}[] = [
  { id: 'UPI', label: 'UPI / QR', subtitle: 'GPay, PhonePe, Paytm', icon: QrCode },
  { id: 'Credit Card', label: 'Card', subtitle: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'Net Banking', label: 'Net Banking', subtitle: 'HDFC, ICICI, SBI, Axis', icon: Landmark },
  { id: 'Cash on Delivery', label: 'Cash on Delivery', subtitle: 'Pay at doorstep', icon: Truck },
];

export function PaymentGatewayModal({
  isOpen,
  contained = false,
  amount,
  orderSummary,
  customerName,
  customerPhone,
  shopName,
  initialMethod = 'UPI',
  allowCod = true,
  onClose,
  onPaymentSuccess,
}: PaymentGatewayModalProps) {
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [stage, setStage] = useState<GatewayStage>('select');
  const [authStepIndex, setAuthStepIndex] = useState(0);

  // UPI details
  const [upiApp, setUpiApp] = useState<'GPay' | 'PhonePe' | 'Paytm'>('GPay');
  const [upiVpa, setUpiVpa] = useState('keerthana@okhdfcbank');
  const [vpaVerified, setVpaVerified] = useState(true);

  // Card details (safe test mask)
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardCvv, setCardCvv] = useState('842');
  const [cardHolder, setCardHolder] = useState(customerName);

  // Net Banking
  const [bankName, setBankName] = useState('HDFC Bank Retail');

  // Result receipt
  const [verifiedRef, setVerifiedRef] = useState('');
  const [verifiedTime, setVerifiedTime] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMethod(initialMethod === 'POS Cash' || initialMethod === 'Split Payment' ? 'UPI' : initialMethod);
      setStage('select');
      setAuthStepIndex(0);
      setCardHolder(customerName);
      setVerifiedRef('');
    }
  }, [isOpen, initialMethod, customerName]);

  if (!isOpen) return null;

  const availableMethods = allowCod
    ? GATEWAY_METHODS
    : GATEWAY_METHODS.filter((m) => m.id !== 'Cash on Delivery');

  const generateRef = (selectedMethod: PaymentMethod) => {
    const suffix = Math.floor(100000 + Math.random() * 899999);
    if (selectedMethod === 'UPI') return `UPI/RZP/${suffix}`;
    if (selectedMethod === 'Credit Card' || selectedMethod === 'Debit Card')
      return `CARD/RZP/${suffix}`;
    if (selectedMethod === 'Net Banking') return `NB/RZP/${suffix}`;
    return `COD/VERIFIED/${suffix}`;
  };

  const handlePayNow = (e: React.FormEvent) => {
    e.preventDefault();
    setStage('authorizing');
    setAuthStepIndex(0);

    const ref = generateRef(method);
    const now = new Date();
    const formattedTime =
      now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ', ' +
      now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    setTimeout(() => setAuthStepIndex(1), 450);
    setTimeout(() => setAuthStepIndex(2), 950);
    setTimeout(() => {
      setVerifiedRef(ref);
      setVerifiedTime(formattedTime);
      setStage('success');
    }, 1450);
  };

  const authSteps =
    method === 'Cash on Delivery'
      ? [
          'Checking PIN code COD eligibility...',
          'Confirming doorstep payment reservation...',
          'Generating COD verification token...',
        ]
      : [
          'Connecting to Razorpay · CakePay 360 Gateway...',
          `Verifying ${method === 'UPI' ? `${upiApp} (${upiVpa})` : method === 'Net Banking' ? bankName : '3D Secure Card Auth'}...`,
          'Capturing settlement & generating UTR reference...',
        ];

  return (
    <div
      className={`${
        contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
      } bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4`}
    >
      <div
        className={`w-full ${
          contained ? 'max-h-[96%]' : 'max-w-lg max-h-[92vh]'
        } bg-[var(--t-card)] border border-[var(--t-border)] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[var(--t-text)]`}
      >
        {/* Gateway Brand Header */}
        <div
          style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
          className="px-4 py-3.5 flex items-center justify-between gap-3 shrink-0"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] opacity-90 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">CakePay 360 · Razorpay Verified Merchant</span>
            </div>
            <div className="text-sm font-semibold truncate mt-0.5">{shopName}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <div className="text-[10px] opacity-85">
                {method === 'Cash on Delivery' ? 'Order Total' : 'Payable'}
              </div>
              <div className="text-sm font-mono font-bold tabular-nums">{formatINR(amount)}</div>
            </div>
            {stage !== 'authorizing' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close payment gateway"
                className="p-1.5 rounded-lg bg-black/15 hover:bg-black/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 text-xs">
          {stage === 'select' && (
            <form onSubmit={handlePayNow} className="space-y-4">
              {/* Order Summary Bar */}
              <div className="bg-[var(--t-subtle)] border border-[var(--t-border)] rounded-xl p-3 space-y-1">
                <div className="text-[11px] font-medium text-[var(--t-muted)]">Payment For</div>
                <div className="font-semibold text-[var(--t-text)] line-clamp-2">{orderSummary}</div>
                <div className="text-[11px] text-[var(--t-muted)] font-mono">
                  {customerName} · {customerPhone}
                </div>
              </div>

              {/* Payment Mode Tabs */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--t-text-secondary)]">
                  Choose Gateway Payment Mode
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {availableMethods.map((m) => {
                    const Icon = m.icon;
                    const active = method === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-2 ${
                          active
                            ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)]'
                            : 'border-[var(--t-border)] bg-[var(--t-bg)] hover:border-[var(--t-primary)]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            active ? 'text-[var(--t-primary)]' : 'text-[var(--t-muted)]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold truncate ${
                              active ? 'text-[var(--t-primary)]' : 'text-[var(--t-text)]'
                            }`}
                          >
                            {m.label}
                          </div>
                          <div className="text-[10px] text-[var(--t-muted)] truncate">
                            {m.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Method-Specific Interactive Inputs */}
              {method === 'UPI' && (
                <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center gap-3">
                    {/* Scannable-style SVG QR */}
                    <div className="w-20 h-20 bg-white p-1.5 rounded-lg border border-slate-200 shrink-0">
                      <svg viewBox="0 0 36 36" className="w-full h-full text-slate-900" fill="currentColor">
                        <rect x="2" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                        <rect x="5" y="5" width="4" height="4" />
                        <rect x="24" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                        <rect x="27" y="5" width="4" height="4" />
                        <rect x="2" y="24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                        <rect x="5" y="27" width="4" height="4" />
                        <rect x="15" y="3" width="3" height="3" />
                        <rect x="19" y="6" width="3" height="3" />
                        <rect x="15" y="10" width="5" height="3" />
                        <rect x="3" y="15" width="4" height="3" />
                        <rect x="10" y="15" width="6" height="4" />
                        <rect x="19" y="15" width="4" height="4" />
                        <rect x="26" y="15" width="7" height="3" />
                        <rect x="15" y="22" width="4" height="4" />
                        <rect x="22" y="21" width="5" height="3" />
                        <rect x="29" y="24" width="4" height="4" />
                        <rect x="16" y="29" width="6" height="4" />
                        <rect x="25" y="29" width="8" height="4" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--t-text)]">
                        Scan & Pay or Tap UPI App
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(['GPay', 'PhonePe', 'Paytm'] as const).map((app) => (
                          <button
                            key={app}
                            type="button"
                            onClick={() => setUpiApp(app)}
                            className={`px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                              upiApp === app
                                ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                                : 'border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text-secondary)]'
                            }`}
                          >
                            {app}
                          </button>
                        ))}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--t-muted)] truncate">
                        Merchant: velvetcrumb@okicici
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] text-[var(--t-muted)]">
                      Customer UPI ID / VPA
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={upiVpa}
                        onChange={(e) => {
                          setUpiVpa(e.target.value);
                          setVpaVerified(false);
                        }}
                        required
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] font-mono text-xs text-[var(--t-text)]"
                      />
                      <button
                        type="button"
                        onClick={() => setVpaVerified(true)}
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[11px] font-medium text-emerald-600 cursor-pointer shrink-0"
                      >
                        {vpaVerified ? 'Verified ✓' : 'Verify ID'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {(method === 'Credit Card' || method === 'Debit Card') && (
                <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-2.5">
                  <div>
                    <label className="block text-[11px] text-[var(--t-muted)] mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      required
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] font-mono text-xs text-[var(--t-text)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[var(--t-muted)] mb-1">
                        Expiry (MM/YY)
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] font-mono text-xs text-[var(--t-text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--t-muted)] mb-1">
                        CVV
                      </label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        required
                        maxLength={4}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] font-mono text-xs text-[var(--t-text)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--t-muted)] mb-1">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      required
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-xs text-[var(--t-text)]"
                    />
                  </div>
                </div>
              )}

              {method === 'Net Banking' && (
                <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-2">
                  <div className="text-[11px] font-medium text-[var(--t-muted)]">
                    Select Bank Portal
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {['HDFC Bank Retail', 'ICICI NetBanking', 'State Bank of India', 'Axis Bank'].map(
                      (bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => setBankName(bank)}
                          className={`px-2.5 py-2 rounded-lg border text-left text-[11px] font-medium cursor-pointer ${
                            bankName === bank
                              ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)] text-[var(--t-primary)]'
                              : 'border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]'
                          }`}
                        >
                          {bank}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {method === 'Cash on Delivery' && (
                <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3.5 space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--t-text)]">
                    Cash / UPI at Doorstep Delivery
                  </div>
                  <p className="text-[11px] text-[var(--t-text-secondary)] leading-relaxed">
                    Your order will be sent to {shopName} for confirmation. Pay {formatINR(amount)} by cash or rider UPI QR when delivered.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between text-[10px] text-[var(--t-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  256-bit SSL Encrypted · PCI-DSS Compliant
                </span>
                <span>Razorpay Auto-Settlement</span>
              </div>

              <button
                type="submit"
                style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
                className="w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer hover:opacity-95 transition-opacity"
              >
                {method === 'Cash on Delivery'
                  ? `Confirm COD Order · ${formatINR(amount)}`
                  : `Authorize & Pay ${formatINR(amount)}`}
              </button>
            </form>
          )}

          {stage === 'authorizing' && (
            <div className="py-8 px-2 text-center space-y-5">
              <div className="w-12 h-12 rounded-full border-4 border-[var(--t-border)] border-t-[var(--t-primary)] animate-spin mx-auto" />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[var(--t-text)]">
                  Processing Secure Payment
                </div>
                <div className="text-xs font-mono text-[var(--t-muted)]">
                  {formatINR(amount)} · {method}
                </div>
              </div>
              <div className="max-w-xs mx-auto space-y-2 text-left bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3">
                {authSteps.map((stepText, idx) => (
                  <div
                    key={stepText}
                    className={`flex items-center gap-2 text-[11px] ${
                      idx <= authStepIndex ? 'text-[var(--t-text)] font-medium' : 'text-[var(--t-muted)] opacity-50'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        idx < authStepIndex
                          ? 'text-emerald-600'
                          : idx === authStepIndex
                            ? 'text-[var(--t-primary)]'
                            : 'text-[var(--t-muted)]'
                      }`}
                    />
                    <span>{stepText}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stage === 'success' && (
            <div className="py-4 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <div className="space-y-1">
                <div className="text-base font-semibold text-[var(--t-text)]">
                  {method === 'Cash on Delivery' ? 'COD Order Verified!' : 'Payment Authorized!'}
                </div>
                <div className="text-xs text-[var(--t-text-secondary)]">
                  {method === 'Cash on Delivery'
                    ? 'Order submitted to shop for instant confirmation.'
                    : `${formatINR(amount)} received securely via ${method}.`}
                </div>
              </div>

              <div className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-3.5 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--t-muted)]">Gateway UTR / Ref</span>
                  <span className="font-mono font-semibold text-[var(--t-text)]">{verifiedRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--t-muted)]">Merchant</span>
                  <span className="font-medium text-[var(--t-text)]">{shopName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--t-muted)]">Verified At</span>
                  <span className="font-mono text-[var(--t-text)]">{verifiedTime}</span>
                </div>
                <div className="flex justify-between border-t border-[var(--t-border)] pt-2">
                  <span className="text-[var(--t-muted)]">Amount</span>
                  <span className="font-mono font-bold text-emerald-600">{formatINR(amount)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onPaymentSuccess({
                    method,
                    gatewayRef: verifiedRef,
                    paidAt: verifiedTime,
                  })
                }
                style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
                className="w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Continue & Send Order to Shop
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
