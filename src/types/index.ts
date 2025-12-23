// Order types
export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: Address;
  deliveryAddress: Address;
  items: OrderItem[];
  status: OrderStatus;
  assignedDriverId?: string;
  estimatedDeliveryTime: string;
  actualDeliveryTime?: string;
  totalAmount: number;
  deliveryFee: number;
  tip?: number;
  distance: number;
  duration: number;
  specialInstructions?: string;
  otp?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  description?: string;
  image?: string;
}

export interface Address {
  id?: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  latitude: number;
  longitude: number;
  buildingInfo?: string;
  landmark?: string;
}

export type OrderStatus = 
  | 'pending' 
  | 'assigned' 
  | 'accepted' 
  | 'picked_up' 
  | 'in_transit' 
  | 'delivered' 
  | 'cancelled';

// Driver types
export interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  vehicleInfo: VehicleInfo;
  location?: DriverLocation;
  isOnline: boolean;
  rating: number;
  totalDeliveries: number;
  earnings: Earnings;
  documents: DriverDocuments;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DriverLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  heading?: number;
  speed?: number;
  timestamp: string;
}

export interface VehicleInfo {
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  licenseNumber: string;
  insuranceExpiry: string;
  registrationExpiry: string;
}

export type VehicleType = 'motorcycle' | 'bicycle' | 'car' | 'van';

export interface DriverDocuments {
  license: DocumentStatus;
  insurance: DocumentStatus;
  registration: DocumentStatus;
  photo: DocumentStatus;
  backgroundCheck: DocumentStatus;
}

export interface DocumentStatus {
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  expiryDate?: string;
  documentUrl?: string;
  rejectionReason?: string;
}

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'expired';

// Earnings types
export interface Earnings {
  today: number;
  week: number;
  month: number;
  total: number;
  deliveryCount: number;
  incentives: Incentive[];
}

export interface Incentive {
  id: string;
  type: 'bonus' | 'peak_hour' | 'distance' | 'rating';
  amount: number;
  description: string;
  date: string;
}

// Route types
export interface Route {
  id: string;
  orders: Order[];
  waypoints: Waypoint[];
  optimized: boolean;
  totalDistance: number;
  estimatedDuration: number;
  actualDuration?: number;
  status: RouteStatus;
  createdAt: string;
}

export interface Waypoint {
  orderId: string;
  address: Address;
  type: 'pickup' | 'delivery';
  sequence: number;
  eta: string;
  status: 'pending' | 'visited' | 'skipped';
}

export type RouteStatus = 'planned' | 'active' | 'completed' | 'cancelled';

// Delivery confirmation types
export interface DeliveryConfirmation {
  orderId: string;
  confirmationType: 'otp' | 'photo' | 'signature' | 'none';
  otp?: string;
  photos: string[];
  signature?: string;
  customerName: string;
  timestamp: string;
  notes?: string;
}

// Support types
export interface SupportTicket {
  id: string;
  driverId: string;
  category: SupportCategory;
  priority: SupportPriority;
  title: string;
  description: string;
  status: SupportStatus;
  assignedTo?: string;
  messages: SupportMessage[];
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export type SupportCategory = 
  | 'technical' 
  | 'payment' 
  | 'customer_issue' 
  | 'vehicle' 
  | 'account' 
  | 'other';

export type SupportPriority = 'low' | 'medium' | 'high' | 'urgent';

export type SupportStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface SupportMessage {
  id: string;
  senderId: string;
  senderType: 'driver' | 'support' | 'system';
  message: string;
  attachments?: string[];
  timestamp: string;
}

// Wallet and payout types
export interface Wallet {
  id: string;
  driverId: string;
  balance: number;
  pendingAmount: number;
  transactions: Transaction[];
  payoutMethods: PayoutMethod[];
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: 'earning' | 'payout' | 'refund' | 'penalty';
  amount: number;
  description: string;
  orderId?: string;
  status: TransactionStatus;
  timestamp: string;
}

export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'cancelled';

export interface PayoutMethod {
  id: string;
  type: 'bank_account' | 'paypal' | 'stripe';
  details: BankAccount | PayPalAccount | StripeAccount;
  isDefault: boolean;
  createdAt: string;
}

export interface BankAccount {
  accountNumber: string;
  routingNumber: string;
  bankName: string;
  accountHolderName: string;
}

export interface PayPalAccount {
  email: string;
}

export interface StripeAccount {
  accountId: string;
  email: string;
}

// Notification types
export interface Notification {
  id: string;
  driverId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: any;
  read: boolean;
  timestamp: string;
}

export type NotificationType = 
  | 'order_assigned' 
  | 'order_accepted' 
  | 'order_cancelled' 
  | 'payment_received' 
  | 'bonus_earned' 
  | 'support_update' 
  | 'system_update';

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Additional types for API
export interface DriverLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  heading?: number;
  speed?: number;
  timestamp: string;
}

export interface DriverStats {
  totalDeliveries: number;
  totalEarnings: number;
  averageRating: number;
  totalDistance: number;
  onTimeDeliveries: number;
  completionRate: number;
  weeklyDeliveries: number;
  weeklyEarnings: number;
}

// Socket events
export interface SocketEvents {
  // Order assignment
  ORDER_ASSIGNED: 'order_assigned';
  ORDER_ACCEPTED: 'order_accepted';
  ORDER_REJECTED: 'order_rejected';
  ORDER_UPDATED: 'order_updated';
  
  // Location updates
  LOCATION_UPDATE: 'location_update';
  LOCATION_SHARED: 'location_shared';
  
  // Route updates
  ROUTE_UPDATED: 'route_updated';
  ROUTE_OPTIMIZED: 'route_optimized';
  
  // Notifications
  NOTIFICATION: 'notification';
  NOTIFICATION_READ: 'notification_read';
}

// Form types
export interface LoginForm {
  email: string;
  password: string;
}

export interface RegistrationForm {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  vehicleInfo: VehicleInfo;
  documents: Partial<DriverDocuments>;
}

export interface PayoutRequest {
  amount: number;
  payoutMethodId: string;
  notes?: string;
}

export interface SupportTicketForm {
  category: SupportCategory;
  priority: SupportPriority;
  title: string;
  description: string;
  attachments?: string[];
}