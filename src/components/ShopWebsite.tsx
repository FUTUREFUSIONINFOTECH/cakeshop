import { useMemo, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  UserCircle,
  ClipboardList,
  ArrowRight,
  Calculator,
  PackagePlus,
  Boxes,
  LogOut,
} from 'lucide-react';
import {
  CatalogProduct,
  CustomerProfile,
  OrderLifecycleStatus,
  OrderRecord,
  PaymentMethod,
  PaymentTransaction,
  ProductAvailability,
  RawMaterialItem,
  ShopOwnerProfile,
  WorkspaceTab,
} from '../types/cakeshop';
import { ReportsView } from './ReportsView';
import { PaymentHistoryView } from './PaymentHistoryView';
import { ProfileView } from './ProfileView';
import { OrdersView } from './OrdersView';
import { ShopPosView } from './ShopPosView';
import { ShopProductsView } from './ShopProductsView';
import { ShopInventoryView } from './ShopInventoryView';
import { SmartImage } from './SmartImage';
import { DemoLoginScreen } from './DemoLoginScreen';

interface ShopWebsiteProps {
  customerProfile: CustomerProfile;
  shopProfile: ShopOwnerProfile;
  payments: PaymentTransaction[];
  orders: OrderRecord[];
  products: CatalogProduct[];
  rawMaterials: RawMaterialItem[];
  isLoggedIn?: boolean;
  onLoginChange?: (loggedIn: boolean) => void;
  onSettleBalance: (paymentId: string, amount: number, method: PaymentMethod) => void;
  onAddPayment: (newPayment: PaymentTransaction) => void;
  onCompletePosSale: (
    payment: PaymentTransaction,
    soldItems: { productId: string; qty: number }[]
  ) => void;
  onAddProduct: (product: CatalogProduct) => void;
  onUpdateProductAvailability: (productId: string, availability: ProductAvailability) => void;
  onAdjustProductStock: (productId: string, delta: number) => void;
  onRestockRawMaterial: (materialId: string, addQty: number) => void;
  onAddRawMaterial: (material: RawMaterialItem) => void;
  onAdjustRawMaterialStock: (materialId: string, delta: number) => void;
  onAdvanceOrderStatus?: (orderNumber: string, nextStatus: OrderLifecycleStatus) => void;
  onRejectOrder?: (orderNumber: string, reason: string) => void;
  onUpdateCustomerProfile: (updated: CustomerProfile) => void;
  onUpdateShopProfile: (updated: ShopOwnerProfile) => void;
}

export function ShopWebsite({
  customerProfile,
  shopProfile,
  payments,
  orders,
  products,
  rawMaterials,
  isLoggedIn = true,
  onLoginChange,
  onSettleBalance,
  onAddPayment,
  onCompletePosSale,
  onAddProduct,
  onUpdateProductAvailability,
  onAdjustProductStock,
  onRestockRawMaterial,
  onAddRawMaterial,
  onAdjustRawMaterialStock,
  onAdvanceOrderStatus,
  onRejectOrder,
  onUpdateCustomerProfile,
  onUpdateShopProfile,
}: ShopWebsiteProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('reports');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');
  const [focusedPaymentId, setFocusedPaymentId] = useState<string | null>(null);

  const pendingCount = useMemo(
    () => payments.filter((p) => p.remainingBalance > 0).length,
    [payments]
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stockQty <= 4).length,
    [products]
  );

  const totalCollected = useMemo(
    () => payments.reduce((s, p) => s + p.paidAmount, 0),
    [payments]
  );

  const pendingConfirmCount = useMemo(
    () => orders.filter((o) => o.status === 'Order Placed').length,
    [orders]
  );

  const navItems: { id: WorkspaceTab; label: string; icon: typeof BarChart3; meta?: string }[] = [
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'pos', label: 'POS Billing', icon: Calculator },
    {
      id: 'products',
      label: 'Products & Add',
      icon: PackagePlus,
      meta: `${products.length}`,
    },
    {
      id: 'inventory',
      label: 'Inventory & Stock',
      icon: Boxes,
      meta: lowStockCount > 0 ? `${lowStockCount} low` : undefined,
    },
    {
      id: 'orders',
      label: 'Orders & Bookings',
      icon: ClipboardList,
      meta: pendingConfirmCount > 0 ? `${pendingConfirmCount} new` : undefined,
    },
    {
      id: 'payments',
      label: 'Payment History',
      icon: CreditCard,
      meta: pendingCount > 0 ? `${pendingCount} due` : undefined,
    },
    { id: 'profile', label: 'Profile Details', icon: UserCircle },
  ];

  const tabTitleMap: Record<WorkspaceTab, string> = {
    reports: 'Reports & Analytics',
    pos: 'POS Billing Counter',
    products: 'Products & Add Product',
    inventory: 'Inventory & Stock',
    orders: 'Orders & Bookings',
    payments: 'Payment History',
    profile: 'Shop Profile Details',
  };

  if (!isLoggedIn) {
    return (
      <DemoLoginScreen
        role="owner"
        shopName={shopProfile.shopName}
        defaultIdentifier={shopProfile.ownerEmail}
        defaultDisplayName={shopProfile.ownerName.split(' ')[0]}
        onLoginSuccess={() => onLoginChange?.(true)}
      />
    );
  }

  return (
    <div className="h-full flex relative overflow-hidden bg-[var(--t-bg)] text-[var(--t-text)]">
      {/* Shop Dashboard Sidebar */}
      <aside className="hidden md:flex w-56 shrink-0 flex-col justify-between bg-[var(--t-card)] border-r border-[var(--t-border)] p-4 overflow-y-auto">
        <div className="space-y-5">
          <div>
            <div className="text-sm font-bold text-[var(--t-text)] truncate">
              {shopProfile.shopName}
            </div>
            <div className="text-[11px] text-[var(--t-muted)] font-mono">{shopProfile.shopId}</div>
          </div>

          <nav className="space-y-1" aria-label="Shop dashboard navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'payments') {
                      setPaymentStatusFilter('All');
                      setFocusedPaymentId(null);
                    }
                    setActiveTab(item.id);
                  }}
                  style={
                    isActive
                      ? { backgroundColor: 'var(--t-primary-soft)', color: 'var(--t-primary)' }
                      : undefined
                  }
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? ''
                      : 'text-[var(--t-text-secondary)] hover:bg-[var(--t-subtle)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.meta && (
                    <span className="text-[10px] font-mono text-amber-600 shrink-0">
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-[var(--t-subtle)] text-left cursor-pointer border-t border-[var(--t-border)] pt-3"
        >
          <SmartImage
            src={shopProfile.ownerAvatarUrl}
            alt={shopProfile.ownerName}
            fallbackType="avatar"
            className="w-8 h-8 rounded-lg object-cover border border-[var(--t-border)] shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[var(--t-text)] truncate">
              {shopProfile.ownerName}
            </div>
            <div className="text-[10px] text-[var(--t-muted)] truncate">Shop Owner</div>
          </div>
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className="shrink-0 z-10 bg-[var(--t-card)] border-b border-[var(--t-border)] px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--t-muted)]">Partner Portal</span>
            <span className="text-[var(--t-muted)]">/</span>
            <span className="font-semibold text-[var(--t-text)]">{tabTitleMap[activeTab]}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Compact Mobile Tabs inside monitor when narrow */}
            <div className="flex md:hidden items-center gap-1 overflow-x-auto">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                      : 'text-[var(--t-text-secondary)]'
                  }`}
                >
                  {item.label.split(' ')[0]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'pos' ? 'inventory' : 'pos')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--t-subtle)] text-[var(--t-text)] cursor-pointer"
            >
              <span>{activeTab === 'pos' ? 'Inventory' : 'Open POS Counter'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {onLoginChange && (
              <button
                type="button"
                onClick={() => onLoginChange(false)}
                title="Sign out to view Shopkeeper Login"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--t-border)] text-[var(--t-text-secondary)] hover:text-[var(--t-text)] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6">
          {activeTab === 'reports' && (
            <ReportsView
              perspective="owner"
              payments={payments}
              orders={orders}
              products={products}
              onOpenPayments={(status) => {
                setPaymentStatusFilter(status ?? 'All');
                setFocusedPaymentId(null);
                setActiveTab('payments');
              }}
            />
          )}

          {activeTab === 'pos' && (
            <ShopPosView
              products={products}
              shopProfile={shopProfile}
              contained
              onCompletePosSale={onCompletePosSale}
            />
          )}

          {activeTab === 'products' && (
            <ShopProductsView
              products={products}
              contained
              onAddProduct={onAddProduct}
              onUpdateAvailability={onUpdateProductAvailability}
            />
          )}

          {activeTab === 'inventory' && (
            <ShopInventoryView
              products={products}
              rawMaterials={rawMaterials}
              contained
              onAddRawMaterial={onAddRawMaterial}
              onAdjustProductStock={onAdjustProductStock}
              onRestockRawMaterial={onRestockRawMaterial}
              onAdjustRawMaterialStock={onAdjustRawMaterialStock}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentHistoryView
              perspective="owner"
              payments={payments}
              shopProfile={shopProfile}
              contained
              initialStatusFilter={paymentStatusFilter}
              focusedPaymentId={focusedPaymentId}
              onClearFocus={() => setFocusedPaymentId(null)}
              onSettleBalance={onSettleBalance}
              onAddPayment={onAddPayment}
              onUpdateShopProfile={onUpdateShopProfile}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              perspective="owner"
              customerProfile={customerProfile}
              shopProfile={shopProfile}
              onUpdateCustomerProfile={onUpdateCustomerProfile}
              onUpdateShopProfile={onUpdateShopProfile}
              ordersCount={orders.length}
              totalSpentOrCollected={totalCollected}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersView
              perspective="owner"
              orders={orders}
              shopProfile={shopProfile}
              contained
              onInspectPayment={(payId) => {
                setPaymentStatusFilter('All');
                setFocusedPaymentId(payId);
                setActiveTab('payments');
              }}
              onAdvanceOrderStatus={onAdvanceOrderStatus}
              onRejectOrder={onRejectOrder}
            />
          )}
        </div>
      </div>
    </div>
  );
}
