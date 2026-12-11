export type AccountPerspective = 'owner' | 'customer';

export type ActiveFrameView =
  | 'all'
  | 'customer-app'
  | 'customer-website'
  | 'shopkeeper-website'
  | 'shopkeeper-app'
  | 'delivery-app';

export type WorkspaceTab =
  | 'reports'
  | 'pos'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'payments'
  | 'profile';

export type ProductAvailability =
  | 'Available'
  | 'Low Stock'
  | 'Pre-Booking Only'
  | 'Out of Stock';

export interface CatalogProduct {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category:
    | 'Cakes'
    | 'Bakery Items'
    | 'Chocolates & Sweets'
    | 'Party Supplies'
    | 'Party Combos';
  shortDesc: string;
  detailedDescription: string;
  flavour: string;
  ingredients: string;
  servings: string;
  shelfLife: string;
  storageInstructions: string;
  egglessAvailable: boolean;
  weights: { label: string; price: number }[];
  originalPrice: number;
  rating: number;
  prepHours: number;
  stockQty: number;
  reservedQty: number;
  availability: ProductAvailability;
  imageUrl: string;
  tag?: string;
}

export interface RawMaterialItem {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
  minThreshold: number;
  supplier: string;
  lastRestocked: string;
}

export type OrderType = 'Immediate' | 'Advance Pre-Booking' | 'Bulk Order' | 'Group Order' | 'POS Counter';

export type FulfillmentType = 'Home Delivery' | 'Store Pickup' | 'Counter Sale';

export type PaymentMethod = 'UPI' | 'Debit Card' | 'Credit Card' | 'Net Banking' | 'Cash on Delivery' | 'POS Cash' | 'Split Payment';

export type PaymentStatus =
  | 'Fully Paid'
  | 'Advance Paid'
  | 'Partially Paid'
  | 'Pending'
  | 'Refunded';

export type OrderLifecycleStatus =
  | 'Order Placed'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export interface InvoiceLineItem {
  name: string;
  variant: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface PaymentTransaction {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  shopName: string;
  orderType: OrderType;
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  gatewayRef: string;
  dateTime: string;
  dateISO: string; // YYYY-MM-DD
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  status: PaymentStatus;
  notes?: string;
  items: InvoiceLineItem[];
}

export interface OrderRecord {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  fulfillmentType: FulfillmentType;
  status: OrderLifecycleStatus;
  orderDate: string;
  scheduledDateTime: string;
  itemSummary: string;
  customizationSummary?: string;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  paymentStatus: PaymentStatus;
  paymentId: string;
  groupCode?: string;
  participantCount?: number;
  quotationNumber?: string;
  deliveryAddress?: string;
  deliveryPartnerName?: string;
  deliveryPartnerPhone?: string;
  deliveryVehicle?: string;
  deliveryEtaMins?: number;
  pickupCode?: string;
  shopConfirmedAt?: string;
  preparingAt?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  rejectionReason?: string;
  handoverOtp?: string;
}

export interface SalesSeriesPoint {
  label: string;
  onlineSales: number;
  posSales: number;
  bulkAndGroupSales: number;
  ordersCount: number;
}

export interface ProductReportItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  imageUrl?: string;
  unitsSold: number;
  revenue: number;
  avgRating: number;
  stockQty: number;
  availability: 'Available' | 'Low Stock' | 'Pre-Booking Only';
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  area: string;
  city: string;
  pinCode: string;
  isDefault: boolean;
  deliveryEligible: boolean;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  mobile: string;
  mobileVerified: boolean;
  email: string;
  emailVerified: boolean;
  dateOfBirth: string;
  avatarUrl: string;
  memberSince: string;
  preferredShop: string;
  dietaryPreference: 'Eggless Preferred' | 'Regular & Eggless' | 'Sugar-Free Options';
  defaultPaymentMethod: PaymentMethod;
  wishlistItems: string[];
  addresses: SavedAddress[];
}

export interface OperatingHour {
  day: string;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
}

export type StaffRole =
  | 'Shop Owner'
  | 'Shop Manager'
  | 'Head Pastry Chef'
  | 'Cake Decorator'
  | 'POS Cashier'
  | 'Shop Staff'
  | 'Delivery Person';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  shift?: string;
  assignedWork?: string;
  status: 'Active' | 'On Leave';
}

export interface ShopOwnerProfile {
  shopId: string;
  shopName: string;
  legalName: string;
  gstin: string;
  ownerName: string;
  ownerRole: string;
  ownerPhone: string;
  ownerEmail: string;
  ownerAvatarUrl: string;
  bannerUrl: string;
  addressLine: string;
  city: string;
  pinCode: string;
  shopRating: number;
  totalReviews: number;
  isApproved: boolean;
  acceptingOrders: boolean;
  storePickupEnabled: boolean;
  homeDeliveryEnabled: boolean;
  codEnabled: boolean;
  advanceBookingPercent: number;
  bulkAdvancePercent: number;
  minAdvanceNoticeHours: number;
  baseDeliveryCharge: number;
  freeDeliveryThreshold: number;
  serviceablePins: string[];
  upcomingHoliday: string;
  operatingHours: OperatingHour[];
  staffMembers: StaffMember[];
}
