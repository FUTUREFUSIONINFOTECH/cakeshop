import { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  MapPin,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  ShieldCheck,
  Clock,
  Heart,
  Users,
} from 'lucide-react';
import {
  AccountPerspective,
  CustomerProfile,
  PaymentMethod,
  SavedAddress,
  ShopOwnerProfile,
  StaffMember,
  StaffRole,
} from '../types/cakeshop';
import { formatINR } from '../utils/formatters';
import { SmartImage } from './SmartImage';

interface ProfileViewProps {
  perspective: AccountPerspective;
  customerProfile: CustomerProfile;
  shopProfile: ShopOwnerProfile;
  onUpdateCustomerProfile: (updated: CustomerProfile) => void;
  onUpdateShopProfile: (updated: ShopOwnerProfile) => void;
  ordersCount: number;
  totalSpentOrCollected: number;
}

const STAFF_ROLES: StaffRole[] = [
  'Shop Owner',
  'Shop Manager',
  'Head Pastry Chef',
  'Cake Decorator',
  'POS Cashier',
  'Shop Staff',
  'Delivery Person',
];

export function ProfileView({
  perspective,
  customerProfile,
  shopProfile,
  onUpdateCustomerProfile,
  onUpdateShopProfile,
  ordersCount,
  totalSpentOrCollected,
}: ProfileViewProps) {
  // Customer edit state
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [custDraft, setCustDraft] = useState<CustomerProfile>(customerProfile);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Other');
  const [addrRecipient, setAddrRecipient] = useState(customerProfile.fullName);
  const [addrPhone, setAddrPhone] = useState(customerProfile.mobile);
  const [addrLine1, setAddrLine1] = useState('');
  const [addrArea, setAddrArea] = useState('');
  const [addrPin, setAddrPin] = useState('600020');

  // Shop Owner edit state
  const [editingShop, setEditingShop] = useState(false);
  const [shopDraft, setShopDraft] = useState<ShopOwnerProfile>(shopProfile);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Admin Staff Management state
  const [staffFilter, setStaffFilter] = useState<'All' | 'Kitchen' | 'Counter & Mgmt' | 'Delivery'>('All');
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('Head Pastry Chef');
  const [staffPhone, setStaffPhone] = useState('+91 ');
  const [staffShift, setStaffShift] = useState('09:00 AM – 06:00 PM');
  const [staffWork, setStaffWork] = useState('');
  const [staffStatus, setStaffStatus] = useState<'Active' | 'On Leave'>('Active');

  const triggerSavedNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2600);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCustomerProfile(custDraft);
    setEditingCustomer(false);
    triggerSavedNotice('Customer profile details updated.');
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLine1.trim() || !addrArea.trim()) return;
    const isEligible = shopProfile.serviceablePins.includes(addrPin.trim());
    const newAddr: SavedAddress = {
      id: `ADDR-${Date.now()}`,
      label: addrLabel.trim() || 'Saved',
      recipientName: addrRecipient.trim() || customerProfile.fullName,
      phone: addrPhone.trim() || customerProfile.mobile,
      line1: addrLine1.trim(),
      area: addrArea.trim(),
      city: 'Chennai',
      pinCode: addrPin.trim(),
      isDefault: customerProfile.addresses.length === 0,
      deliveryEligible: isEligible,
    };
    const updated = {
      ...customerProfile,
      addresses: [...customerProfile.addresses, newAddr],
    };
    onUpdateCustomerProfile(updated);
    setCustDraft(updated);
    setAddrLine1('');
    setAddrArea('');
    setShowAddAddress(false);
    triggerSavedNotice('Delivery address added.');
  };

  const handleSetDefaultAddress = (addrId: string) => {
    const updated = {
      ...customerProfile,
      addresses: customerProfile.addresses.map((a) => ({
        ...a,
        isDefault: a.id === addrId,
      })),
    };
    onUpdateCustomerProfile(updated);
    setCustDraft(updated);
    triggerSavedNotice('Default delivery address updated.');
  };

  const handleDeleteAddress = (addrId: string) => {
    const updated = {
      ...customerProfile,
      addresses: customerProfile.addresses.filter((a) => a.id !== addrId),
    };
    onUpdateCustomerProfile(updated);
    setCustDraft(updated);
  };

  const handleSaveShop = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateShopProfile(shopDraft);
    setEditingShop(false);
    triggerSavedNotice('Shop owner & business profile saved.');
  };

  const handleToggleAcceptingOrders = () => {
    const next = !shopProfile.acceptingOrders;
    onUpdateShopProfile({ ...shopProfile, acceptingOrders: next });
    triggerSavedNotice(next ? 'Store is now Accepting Orders.' : 'Online & POS orders paused.');
  };

  const handleToggleDayOpen = (day: string) => {
    const updatedHours = shopProfile.operatingHours.map((slot) =>
      slot.day === day ? { ...slot, isOpen: !slot.isOpen } : slot
    );
    onUpdateShopProfile({ ...shopProfile, operatingHours: updatedHours });
    triggerSavedNotice(`Updated schedule for ${day}.`);
  };

  const openAddStaffForm = () => {
    setEditingStaffId(null);
    setStaffName('');
    setStaffRole('Shop Staff');
    setStaffPhone('+91 98400 ');
    setStaffShift('09:30 AM – 06:30 PM');
    setStaffWork('');
    setStaffStatus('Active');
    setShowStaffForm(true);
  };

  const openEditStaffForm = (staff: StaffMember) => {
    setEditingStaffId(staff.id);
    setStaffName(staff.name);
    setStaffRole(staff.role);
    setStaffPhone(staff.phone);
    setStaffShift(staff.shift || '09:00 AM – 06:00 PM');
    setStaffWork(staff.assignedWork || '');
    setStaffStatus(staff.status);
    setShowStaffForm(true);
  };

  const handleSaveStaffMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;

    const payload: StaffMember = {
      id: editingStaffId || `STF-${Date.now().toString().slice(-3)}`,
      name: staffName.trim(),
      role: staffRole,
      phone: staffPhone.trim() || '+91 98400 00000',
      shift: staffShift.trim() || '09:00 AM – 06:00 PM',
      assignedWork:
        staffWork.trim() || `Handles daily ${staffRole.toLowerCase()} responsibilities.`,
      status: staffStatus,
    };

    const nextStaff = editingStaffId
      ? shopProfile.staffMembers.map((s) => (s.id === editingStaffId ? payload : s))
      : [...shopProfile.staffMembers, payload];

    onUpdateShopProfile({ ...shopProfile, staffMembers: nextStaff });
    setShowStaffForm(false);
    setEditingStaffId(null);
    triggerSavedNotice(
      editingStaffId
        ? `Updated work assignment for ${payload.name}.`
        : `Added ${payload.name} (${payload.role}) to shop team.`
    );
  };

  const handleToggleStaffStatus = (staffId: string) => {
    const nextStaff = shopProfile.staffMembers.map((s) =>
      s.id === staffId
        ? { ...s, status: (s.status === 'Active' ? 'On Leave' : 'Active') as 'Active' | 'On Leave' }
        : s
    );
    onUpdateShopProfile({ ...shopProfile, staffMembers: nextStaff });
    triggerSavedNotice('Staff duty status updated.');
  };

  const handleDeleteStaff = (staffId: string) => {
    if (shopProfile.staffMembers.length <= 1) return;
    const nextStaff = shopProfile.staffMembers.filter((s) => s.id !== staffId);
    onUpdateShopProfile({ ...shopProfile, staffMembers: nextStaff });
    triggerSavedNotice('Staff member removed from roster.');
  };

  const staffStats = useMemo(() => {
    const activeCount = shopProfile.staffMembers.filter((s) => s.status === 'Active').length;
    const onLeaveCount = shopProfile.staffMembers.filter((s) => s.status === 'On Leave').length;
    const kitchenCount = shopProfile.staffMembers.filter(
      (s) => s.role === 'Head Pastry Chef' || s.role === 'Cake Decorator'
    ).length;
    const deliveryCount = shopProfile.staffMembers.filter(
      (s) => s.role === 'Delivery Person'
    ).length;
    return {
      total: shopProfile.staffMembers.length,
      activeCount,
      onLeaveCount,
      kitchenCount,
      deliveryCount,
    };
  }, [shopProfile.staffMembers]);

  const filteredStaff = useMemo(() => {
    return shopProfile.staffMembers.filter((s) => {
      if (staffFilter === 'All') return true;
      if (staffFilter === 'Kitchen') {
        return s.role === 'Head Pastry Chef' || s.role === 'Cake Decorator';
      }
      if (staffFilter === 'Delivery') {
        return s.role === 'Delivery Person';
      }
      return (
        s.role === 'Shop Owner' ||
        s.role === 'Shop Manager' ||
        s.role === 'POS Cashier' ||
        s.role === 'Shop Staff'
      );
    });
  }, [shopProfile.staffMembers, staffFilter]);

  if (perspective === 'customer') {
    return (
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--t-border)] pb-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--t-muted)]">
              Customer Account · {customerProfile.id} · Member since {customerProfile.memberSince}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--t-text)]">
              Profile Details & Saved Addresses
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedNotice}
              </span>
            )}
            {!editingCustomer ? (
              <button
                type="button"
                onClick={() => {
                  setCustDraft(customerProfile);
                  setEditingCustomer(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:bg-[#881337] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditingCustomer(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg hover:bg-[var(--t-bg)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </div>

        {/* Identity Banner + Account Stats */}
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <SmartImage
              src={customerProfile.avatarUrl}
              alt={customerProfile.fullName}
              fallbackType="avatar"
              className="w-20 h-20 rounded-xl object-cover border border-[var(--t-border)] shrink-0"
            />
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-[var(--t-text)]">{customerProfile.fullName}</h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--t-text-secondary)]">
                <span className="inline-flex items-center gap-1 font-mono">
                  {customerProfile.mobile}
                  {customerProfile.mobileVerified && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-label="Verified mobile" />
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {customerProfile.email}
                  {customerProfile.emailVerified && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-label="Verified email" />
                  )}
                </span>
              </div>
              <div className="text-xs text-[var(--t-muted)]">
                Preferred Shop: {customerProfile.preferredShop}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t md:border-t-0 md:border-l border-[var(--t-border)] pt-4 md:pt-0 md:pl-6 shrink-0">
            <div>
              <div className="text-xs text-[var(--t-muted)]">Orders</div>
              <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--t-text)]">
                {ordersCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--t-muted)]">Total Paid</div>
              <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--t-text)]">
                {formatINR(totalSpentOrCollected)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--t-muted)]">Saved Addresses</div>
              <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--t-text)]">
                {customerProfile.addresses.length}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personal Details Form / View */}
          <form
            onSubmit={handleSaveCustomer}
            className="lg:col-span-2 bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--t-border)] pb-3">
              <h3 className="text-base font-semibold text-[var(--t-text)]">
                Personal & Order Preferences
              </h3>
              {editingCustomer && (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:bg-[#881337] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">Full Name</label>
                {editingCustomer ? (
                  <input
                    type="text"
                    value={custDraft.fullName}
                    onChange={(e) => setCustDraft({ ...custDraft, fullName: e.target.value })}
                    required
                    className="w-full px-3 py-2 text-sm bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                  />
                ) : (
                  <div className="font-medium text-[var(--t-text)]">{customerProfile.fullName}</div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                  Mobile Number
                </label>
                {editingCustomer ? (
                  <input
                    type="text"
                    value={custDraft.mobile}
                    onChange={(e) => setCustDraft({ ...custDraft, mobile: e.target.value })}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                  />
                ) : (
                  <div className="font-mono text-[var(--t-text)] flex items-center gap-2">
                    <span>{customerProfile.mobile}</span>
                    <span style={{ color: 'var(--t-success-text)' }} className="text-xs font-sans">
                      Verified
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                  Email Address
                </label>
                {editingCustomer ? (
                  <input
                    type="email"
                    value={custDraft.email}
                    onChange={(e) => setCustDraft({ ...custDraft, email: e.target.value })}
                    required
                    className="w-full px-3 py-2 text-sm bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                  />
                ) : (
                  <div className="font-medium text-[var(--t-text)]">{customerProfile.email}</div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                  Date of Birth
                </label>
                {editingCustomer ? (
                  <input
                    type="date"
                    value={custDraft.dateOfBirth}
                    onChange={(e) => setCustDraft({ ...custDraft, dateOfBirth: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-[var(--t-bg)] text-[var(--t-text)] border border-[var(--t-border)] rounded-lg focus:outline-none focus:border-[var(--t-primary)]"
                  />
                ) : (
                  <div className="font-mono text-[var(--t-text)]">{customerProfile.dateOfBirth}</div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                  Dietary Preference
                </label>
                {editingCustomer ? (
                  <select
                    value={custDraft.dietaryPreference}
                    onChange={(e) =>
                      setCustDraft({
                        ...custDraft,
                        dietaryPreference: e.target.value as CustomerProfile['dietaryPreference'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg bg-[var(--t-bg)] text-[var(--t-text)] focus:outline-none focus:border-[var(--t-primary)]"
                  >
                    <option value="Eggless Preferred">Eggless Preferred</option>
                    <option value="Regular & Eggless">Regular & Eggless</option>
                    <option value="Sugar-Free Options">Sugar-Free Options</option>
                  </select>
                ) : (
                  <div className="font-medium text-[var(--t-text)]">{customerProfile.dietaryPreference}</div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                  Default Payment Method
                </label>
                {editingCustomer ? (
                  <select
                    value={custDraft.defaultPaymentMethod}
                    onChange={(e) =>
                      setCustDraft({
                        ...custDraft,
                        defaultPaymentMethod: e.target.value as PaymentMethod,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg bg-[var(--t-bg)] text-[var(--t-text)] focus:outline-none focus:border-[var(--t-primary)]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="Cash on Delivery">Cash on Delivery</option>
                  </select>
                ) : (
                  <div className="font-medium text-[var(--t-text)]">
                    {customerProfile.defaultPaymentMethod}
                  </div>
                )}
              </div>
            </div>
          </form>

          {/* Wishlist Panel */}
          <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--t-border)] pb-3">
              <h3 className="text-base font-semibold text-[var(--t-text)]">Saved Wishlist</h3>
              <Heart className="w-4 h-4 text-[var(--t-primary)]" />
            </div>
            <ul className="divide-y divide-[var(--t-border)] text-sm">
              {customerProfile.wishlistItems.map((item) => (
                <li key={item} className="py-3 text-[var(--t-text)] font-medium">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Saved Delivery Addresses */}
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--t-border)] pb-4">
            <div>
              <h3 className="text-base font-semibold text-[var(--t-text)]">Saved Delivery Addresses</h3>
              <p className="text-xs text-[var(--t-muted)] mt-0.5">
                PIN code availability is automatically checked against {shopProfile.shopName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-subtle)] rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Address</span>
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                placeholder="Label (Home, Office, Event)"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="px-3 py-2 text-sm bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg"
              />
              <input
                type="text"
                placeholder="Recipient Name"
                value={addrRecipient}
                onChange={(e) => setAddrRecipient(e.target.value)}
                className="px-3 py-2 text-sm bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg"
              />
              <input
                type="text"
                placeholder="Phone"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                className="px-3 py-2 text-sm font-mono bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg"
              />
              <input
                type="text"
                placeholder="Street / Flat / Building *"
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                required
                className="sm:col-span-2 px-3 py-2 text-sm bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Area *"
                  value={addrArea}
                  onChange={(e) => setAddrArea(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="PIN"
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value)}
                  required
                  className="w-28 px-3 py-2 text-sm font-mono bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg"
                />
              </div>
              <div className="sm:col-span-3 flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddAddress(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg cursor-pointer"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customerProfile.addresses.map((addr) => (
              <div
                key={addr.id}
                className="border border-[var(--t-border)] rounded-lg p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--t-text)]">
                      <MapPin className="w-3.5 h-3.5 text-[var(--t-primary)]" />
                      <span>{addr.label}</span>
                      {addr.isDefault && (
                        <span className="text-xs font-medium text-emerald-700">· Default</span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-[var(--t-muted)]">PIN {addr.pinCode}</span>
                  </div>
                  <p className="text-sm text-[var(--t-text-secondary)]">{addr.line1}</p>
                  <p className="text-xs text-[var(--t-muted)]">
                    {addr.area}, {addr.city} · {addr.recipientName} ({addr.phone})
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      addr.deliveryEligible ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {addr.deliveryEligible
                      ? 'Home Delivery & Express Slot Available'
                      : 'Outside standard delivery radius — Store Pickup available'}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--t-border)] pt-3">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultAddress(addr.id)}
                      className="text-xs font-medium text-[var(--t-primary)] hover:underline cursor-pointer"
                    >
                      Set as Default
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Primary delivery location</span>
                  )}

                  {customerProfile.addresses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="inline-flex items-center gap-1 text-xs text-[var(--t-muted)] hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Shop Owner Profile & Configuration View
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--t-border)] pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--t-muted)]">
            Shop Profile & Store Configuration · {shopProfile.shopId}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--t-text)]">
            Shop Owner & Business Profile
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {savedNotice}
            </span>
          )}
          {!editingShop ? (
            <button
              type="button"
              onClick={() => {
                setShopDraft(shopProfile);
                setEditingShop(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:bg-[#881337] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Shop Profile</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setEditingShop(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--t-text-secondary)] bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg hover:bg-[var(--t-bg)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      {/* Storefront Banner & Owner Lockup */}
      <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
        <div className="relative h-48 sm:h-56 w-full bg-slate-900">
          <SmartImage
            src={shopProfile.bannerUrl}
            alt={shopProfile.shopName}
            fallbackType="banner"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-white">
            <div>
              <div className="text-xs text-slate-200">
                {shopProfile.legalName} · GSTIN {shopProfile.gstin}
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold mt-0.5">{shopProfile.shopName}</h2>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-100">
              Rating {shopProfile.shopRating} / 5 ({shopProfile.totalReviews} reviews)
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <SmartImage
              src={shopProfile.ownerAvatarUrl}
              alt={shopProfile.ownerName}
              fallbackType="avatar"
              className="w-16 h-16 rounded-xl object-cover border border-[var(--t-border)] shrink-0"
            />
            <div>
              <div className="text-base font-semibold text-[var(--t-text)]">{shopProfile.ownerName}</div>
              <div className="text-xs text-[var(--t-text-secondary)]">{shopProfile.ownerRole}</div>
              <div className="text-xs font-mono text-[var(--t-muted)] mt-0.5">
                {shopProfile.ownerPhone} · {shopProfile.ownerEmail}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span
              style={{ color: 'var(--t-success-text)' }}
              className="inline-flex items-center gap-1.5 font-medium"
            >
              <ShieldCheck className="w-4 h-4" />
              {shopProfile.isApproved ? 'Admin Verified Outlet' : 'Pending Approval'}
            </span>
            <span className="text-[var(--t-border)]">|</span>
            <button
              type="button"
              onClick={handleToggleAcceptingOrders}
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {shopProfile.acceptingOrders ? 'Accepting Online & POS Orders' : 'Orders Paused (Tap to Resume)'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Editable Business & Payment Config */}
      <form onSubmit={handleSaveShop} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--t-border)] pb-3">
            <h3 className="text-base font-semibold text-[var(--t-text)]">Business & Contact Details</h3>
            {editingShop && (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg hover:bg-[#881337] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save All</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">Shop Name</label>
              {editingShop ? (
                <input
                  type="text"
                  value={shopDraft.shopName}
                  onChange={(e) => setShopDraft({ ...shopDraft, shopName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-medium text-[var(--t-text)]">{shopProfile.shopName}</div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">GSTIN</label>
              {editingShop ? (
                <input
                  type="text"
                  value={shopDraft.gstin}
                  onChange={(e) => setShopDraft({ ...shopDraft, gstin: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-mono text-[var(--t-text)]">{shopProfile.gstin}</div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">Owner Name</label>
              {editingShop ? (
                <input
                  type="text"
                  value={shopDraft.ownerName}
                  onChange={(e) => setShopDraft({ ...shopDraft, ownerName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-medium text-[var(--t-text)]">{shopProfile.ownerName}</div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">Contact Phone</label>
              {editingShop ? (
                <input
                  type="text"
                  value={shopDraft.ownerPhone}
                  onChange={(e) => setShopDraft({ ...shopDraft, ownerPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-mono text-[var(--t-text)]">{shopProfile.ownerPhone}</div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">Store Address</label>
              {editingShop ? (
                <input
                  type="text"
                  value={shopDraft.addressLine}
                  onChange={(e) => setShopDraft({ ...shopDraft, addressLine: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="text-[var(--t-text)]">
                  {shopProfile.addressLine}, {shopProfile.city} — {shopProfile.pinCode}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                Scheduled Holiday Notice
              </label>
              {editingShop ? (
                <input
                  type="text"
                  value={shopDraft.upcomingHoliday}
                  onChange={(e) => setShopDraft({ ...shopDraft, upcomingHoliday: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="text-[var(--t-text-secondary)]">{shopProfile.upcomingHoliday}</div>
              )}
            </div>
          </div>
        </div>

        {/* Delivery, Pickup & Advance Payment Configuration */}
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5">
          <div className="border-b border-[var(--t-border)] pb-3">
            <h3 className="text-base font-semibold text-[var(--t-text)]">
              Delivery, Pickup & Advance Rules
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                Pre-Booking Advance %
              </label>
              {editingShop ? (
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={shopDraft.advanceBookingPercent}
                  onChange={(e) =>
                    setShopDraft({ ...shopDraft, advanceBookingPercent: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-mono tabular-nums font-medium text-[var(--t-text)]">
                  {shopProfile.advanceBookingPercent}% upfront
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                Bulk Order Advance %
              </label>
              {editingShop ? (
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={shopDraft.bulkAdvancePercent}
                  onChange={(e) =>
                    setShopDraft({ ...shopDraft, bulkAdvancePercent: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-mono tabular-nums font-medium text-[var(--t-text)]">
                  {shopProfile.bulkAdvancePercent}% on quote
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                Base Delivery Fee (INR)
              </label>
              {editingShop ? (
                <input
                  type="number"
                  min={0}
                  value={shopDraft.baseDeliveryCharge}
                  onChange={(e) =>
                    setShopDraft({ ...shopDraft, baseDeliveryCharge: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-mono tabular-nums font-medium text-[var(--t-text)]">
                  {formatINR(shopProfile.baseDeliveryCharge)}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--t-muted)] mb-1">
                Free Delivery Above
              </label>
              {editingShop ? (
                <input
                  type="number"
                  min={0}
                  value={shopDraft.freeDeliveryThreshold}
                  onChange={(e) =>
                    setShopDraft({ ...shopDraft, freeDeliveryThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-[var(--t-border)] rounded-lg"
                />
              ) : (
                <div className="font-mono tabular-nums font-medium text-[var(--t-text)]">
                  {formatINR(shopProfile.freeDeliveryThreshold)}
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-[var(--t-border)] pt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--t-text-secondary)]">Home Delivery & Store Pickup</span>
              <span className="font-medium text-emerald-700">
                {shopProfile.homeDeliveryEnabled && shopProfile.storePickupEnabled
                  ? 'Both Enabled'
                  : 'Partial'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--t-text-secondary)]">Cash on Delivery (Eligible Orders)</span>
              <span className="font-medium text-[var(--t-text)]">
                {shopProfile.codEnabled ? 'Enabled (Up to ₹2,500)' : 'Disabled'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--t-text-secondary)]">Serviceable PIN Codes</span>
              <span className="font-mono text-[var(--t-text)]">
                {shopProfile.serviceablePins.join(', ')}
              </span>
            </div>
          </div>
        </div>
      </form>

      {/* Admin Staff Management & Work Allocation */}
      <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--t-border)] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--t-primary)]">
              <Users className="w-4 h-4" />
              <span>Admin Team Directory · Who Works Here & Assigned Responsibilities</span>
            </div>
            <h3 className="text-lg font-semibold text-[var(--t-text)]">
              Staff Management & Work Allocation ({staffStats.total} Members)
            </h3>
          </div>
          <button
            type="button"
            onClick={openAddStaffForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--t-primary)] text-[var(--t-primary-text)] rounded-lg cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Staff & Assign Work</span>
          </button>
        </div>

        {/* Team KPI Strip + Role Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--t-text-secondary)]">
            <span>
              Active On Duty:{' '}
              <strong className="font-mono text-emerald-700">{staffStats.activeCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              On Leave:{' '}
              <strong className="font-mono text-amber-700">{staffStats.onLeaveCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Kitchen Team: <strong className="font-mono">{staffStats.kitchenCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Delivery Fleet: <strong className="font-mono">{staffStats.deliveryCount}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto">
            {(['All', 'Kitchen', 'Counter & Mgmt', 'Delivery'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setStaffFilter(grp)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  staffFilter === grp
                    ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                    : 'bg-[var(--t-bg)] border border-[var(--t-border)] text-[var(--t-text-secondary)]'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>

        {/* Add / Edit Staff Form */}
        {showStaffForm && (
          <form
            onSubmit={handleSaveStaffMember}
            className="bg-[var(--t-bg)] border border-[var(--t-border)] rounded-xl p-4 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--t-text)]">
                {editingStaffId ? 'Edit Staff Member & Work Assignment' : 'Add New Staff Member'}
              </span>
              <button
                type="button"
                onClick={() => setShowStaffForm(false)}
                className="p-1 text-[var(--t-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-[var(--t-muted)] mb-1">Staff Name *</label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="e.g. Rajeshwari K."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[var(--t-muted)] mb-1">Role / Designation</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--t-muted)] mb-1">Phone Number</label>
                <input
                  type="text"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  placeholder="+91 98400 XXXXX"
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[var(--t-muted)] mb-1">Shift Timings</label>
                <input
                  type="text"
                  value={staffShift}
                  onChange={(e) => setStaffShift(e.target.value)}
                  placeholder="09:00 AM – 06:00 PM"
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[11px] text-[var(--t-muted)] mb-1">
                  Assigned Work & Daily Responsibilities *
                </label>
                <input
                  type="text"
                  required
                  value={staffWork}
                  onChange={(e) => setStaffWork(e.target.value)}
                  placeholder="e.g. Custom fondant icing, birthday cake lettering & quality inspection"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[var(--t-muted)] mb-1">Duty Status</label>
                <select
                  value={staffStatus}
                  onChange={(e) => setStaffStatus(e.target.value as 'Active' | 'On Leave')}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[var(--t-text)]"
                >
                  <option value="Active">Active (On Duty)</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowStaffForm(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] font-semibold cursor-pointer"
              >
                {editingStaffId ? 'Update Staff Work' : 'Save Staff Member'}
              </button>
            </div>
          </form>
        )}

        {/* Staff Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredStaff.map((staff) => (
            <div
              key={staff.id}
              className="border border-[var(--t-border)] bg-[var(--t-bg)] rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[var(--t-text)]">{staff.name}</div>
                    <div className="text-xs font-medium text-[var(--t-primary)] mt-0.5">
                      {staff.role} · <span className="font-mono text-[var(--t-muted)]">{staff.phone}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleStaffStatus(staff.id)}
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
                    className="px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 cursor-pointer border"
                  >
                    {staff.status}
                  </button>
                </div>

                {staff.shift && (
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--t-muted)]">
                    <Clock className="w-3 h-3" />
                    <span>Shift: {staff.shift}</span>
                  </div>
                )}

                <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-lg p-2.5 text-xs text-[var(--t-text-secondary)]">
                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--t-muted)] mb-0.5">
                    <Briefcase className="w-3 h-3" />
                    <span>Assigned Work</span>
                  </div>
                  <div className="text-[var(--t-text)] leading-relaxed">
                    {staff.assignedWork || 'General bakery & counter operations support.'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--t-border)] pt-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => openEditStaffForm(staff)}
                  className="inline-flex items-center gap-1 font-medium text-[var(--t-primary)] hover:underline cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit Role / Work</span>
                </button>
                {shopProfile.staffMembers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteStaff(staff.id)}
                    className="inline-flex items-center gap-1 text-[var(--t-muted)] hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Weekly Operating Hours */}
      <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-[var(--t-text)]">Weekly Operating Hours</h3>
          <span className="text-xs text-[var(--t-muted)]">Click status to toggle Open / Closed</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 divide-y divide-[var(--t-border)] text-sm">
          {shopProfile.operatingHours.map((slot) => (
            <div key={slot.day} className="py-2.5 flex items-center justify-between">
              <span className="font-medium text-[var(--t-text)]">{slot.day}</span>
              <button
                type="button"
                onClick={() => handleToggleDayOpen(slot.day)}
                style={
                  !slot.isOpen
                    ? {
                        backgroundColor: 'var(--t-danger-bg)',
                        borderColor: 'var(--t-danger-border)',
                        color: 'var(--t-danger-text)',
                      }
                    : undefined
                }
                className={`font-mono tabular-nums text-xs px-2 py-1 rounded border cursor-pointer ${
                  slot.isOpen
                    ? 'border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text-secondary)]'
                    : ''
                }`}
              >
                {slot.isOpen ? `${slot.openTime} – ${slot.closeTime}` : 'Closed'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
