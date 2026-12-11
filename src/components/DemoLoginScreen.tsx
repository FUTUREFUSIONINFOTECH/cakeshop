import { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Smartphone, Store, Truck, User } from 'lucide-react';
import { AccountPerspective } from '../types/cakeshop';

interface DemoLoginScreenProps {
  role: AccountPerspective | 'delivery';
  shopName: string;
  compact?: boolean;
  defaultIdentifier: string;
  defaultDisplayName: string;
  onLoginSuccess: () => void;
}

export function DemoLoginScreen({
  role,
  shopName,
  compact = false,
  defaultIdentifier,
  defaultDisplayName,
  onLoginSuccess,
}: DemoLoginScreenProps) {
  const [identifier, setIdentifier] = useState(defaultIdentifier);
  const [authMode, setAuthMode] = useState<'otp' | 'password'>('otp');
  const [otpSent, setOtpSent] = useState(false);
  const [otpOrPass, setOtpOrPass] = useState('482910');

  const isShop = role === 'owner';
  const isDelivery = role === 'delivery';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'otp' && !otpSent) {
      setOtpSent(true);
      return;
    }
    onLoginSuccess();
  };

  return (
    <div
      className={`flex-1 min-h-full flex items-center justify-center bg-[var(--t-bg)] text-[var(--t-text)] ${
        compact ? 'p-4' : 'p-6 sm:p-10'
      }`}
    >
      <div
        className={`w-full ${
          compact ? 'max-w-xs' : 'max-w-md'
        } bg-[var(--t-card)] border border-[var(--t-border)] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm`}
      >
        <div className="flex items-center gap-3">
          <div
            style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          >
            {isDelivery ? (
              <Truck className="w-5 h-5" />
            ) : isShop ? (
              <Store className="w-5 h-5" />
            ) : (
              <User className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[var(--t-muted)] truncate">
              {shopName} · Cake Shop 360
            </div>
            <h2 className="text-base font-semibold text-[var(--t-text)]">
              {isDelivery
                ? 'Delivery Partner Login'
                : isShop
                  ? 'Shopkeeper Partner Login'
                  : 'Customer Sign In'}
            </h2>
          </div>
        </div>

        {/* Auth Method Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--t-subtle)] border border-[var(--t-border)] text-[11px]">
          <button
            type="button"
            onClick={() => {
              setAuthMode('otp');
              setOtpOrPass('482910');
            }}
            className={`py-1.5 rounded font-medium cursor-pointer ${
              authMode === 'otp'
                ? 'bg-[var(--t-card)] text-[var(--t-text)] shadow-xs'
                : 'text-[var(--t-text-secondary)]'
            }`}
          >
            Mobile / Email OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('password');
              setOtpOrPass('••••••••');
            }}
            className={`py-1.5 rounded font-medium cursor-pointer ${
              authMode === 'password'
                ? 'bg-[var(--t-card)] text-[var(--t-text)] shadow-xs'
                : 'text-[var(--t-text-secondary)]'
            }`}
          >
            Password Login
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-[11px] text-[var(--t-muted)] mb-1">
              {isDelivery
                ? 'Rider ID / Mobile'
                : isShop
                  ? 'Partner Email / Mobile'
                  : 'Registered Email / Phone'}
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] font-mono text-xs"
            />
          </div>

          {(authMode === 'password' || otpSent) && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-[var(--t-muted)]">
                  {authMode === 'otp' ? '6-Digit OTP (Auto-filled Demo)' : 'Account Password'}
                </label>
                {authMode === 'otp' && (
                  <span className="text-[10px] text-emerald-600 font-medium inline-flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" /> OTP Sent
                  </span>
                )}
              </div>
              <input
                type={authMode === 'password' ? 'password' : 'text'}
                required
                value={otpOrPass}
                onChange={(e) => setOtpOrPass(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] font-mono text-xs"
              />
            </div>
          )}

          <button
            type="submit"
            style={{ backgroundColor: 'var(--t-primary)', color: 'var(--t-primary-text)' }}
            className="w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            {authMode === 'otp' && !otpSent ? (
              <>
                <Smartphone className="w-3.5 h-3.5" />
                <span>Send Verification OTP</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {isDelivery
                    ? 'Sign In to Delivery Partner App'
                    : isShop
                      ? 'Sign In to Partner Portal'
                      : 'Verify & Continue Shopping'}
                </span>
              </>
            )}
          </button>
        </form>

        <div className="border-t border-[var(--t-border)] pt-3 space-y-2">
          <button
            type="button"
            onClick={onLoginSuccess}
            className="w-full py-2 rounded-lg text-xs font-medium border border-[var(--t-border)] bg-[var(--t-subtle)] text-[var(--t-text)] hover:opacity-90 cursor-pointer"
          >
            1-Click Instant Demo Login ({defaultDisplayName})
          </button>
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-[var(--t-muted)]">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            <span>
              {isDelivery
                ? 'Live Delivery Route, COD Collection & Customer OTP Handover'
                : isShop
                  ? 'POS, Order Confirmation & Payment Gateway Access'
                  : 'Live Order Tracking, Saved Addresses & UPI Invoices'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
