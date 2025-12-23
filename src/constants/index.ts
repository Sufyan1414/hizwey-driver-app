import { Platform } from 'react-native';

// API Configuration
export const API_BASE_URL = 'https://your-backend-api.com/api';
export const API_TIMEOUT = 30000; // 30 seconds

// Socket Configuration
export const SOCKET_URL = 'https://your-backend-api.com';
export const SOCKET_OPTIONS = {
  transports: ['websocket'],
  timeout: 20000,
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5,
};

// Map Configuration
export const GOOGLE_MAPS_API_KEY = 'YOUR_GOOGLE_MAPS_API_KEY';
export const MAP_STYLE = [
  {
    featureType: 'poi',
    elementType: 'labels',
    stylers: [{ visibility: 'off' }],
  },
];

// Location Configuration
export const LOCATION_CONFIG = {
  accuracy: {
    high: {
      accuracy: Platform.OS === 'ios' ? 100 : 100,
      timeInterval: 5000,
      distanceInterval: 5,
    },
    balanced: {
      accuracy: Platform.OS === 'ios' ? 1000 : 1000,
      timeInterval: 10000,
      distanceInterval: 10,
    },
    low: {
      accuracy: Platform.OS === 'ios' ? 3000 : 3000,
      timeInterval: 30000,
      distanceInterval: 50,
    },
  },
  minAccuracy: 100,
  updateInterval: 30000, // 30 seconds
  distanceInterval: 10, // 10 meters
  timeout: 15000,
  maximumAge: 300000, // 5 minutes
};

// Notification Configuration
export const NOTIFICATION_CONFIG = {
  channel: {
    id: 'driver_app_channel',
    name: 'Driver App Notifications',
    importance: 'high',
    vibration: true,
  },
  permissions: {
    alert: true,
    badge: true,
    sound: true,
    carPlay: true,
    provisional: false,
  },
};

// Background Task Configuration
export const BACKGROUND_TASK_CONFIG = {
  taskName: 'background_location_update',
  interval: 300000, // 5 minutes
  requirements: {
    required: [],
    optional: ['connectivity', 'batteryOptimization'],
  },
};

// Order Configuration
export const ORDER_CONFIG = {
  acceptanceTimeout: 60, // 60 seconds
  autoAcceptDelay: 5, // 5 seconds
  maximumActiveOrders: 3,
  routeOptimizationMaxOrders: 5,
  deliveryConfirmationTimeout: 300, // 5 minutes
};

// Earnings Configuration
export const EARNINGS_CONFIG = {
  minimumPayoutAmount: 10,
  payoutProcessingFee: 0.5,
  peakHours: {
    start: '11:00',
    end: '14:00',
    multiplier: 1.5,
  },
  peakDays: ['friday', 'saturday', 'sunday'],
  ratingBonusThreshold: 4.8,
  ratingBonusAmount: 5,
};

// Route Configuration
export const ROUTE_CONFIG = {
  maxWaypoints: 25,
  optimizationTimeout: 10000, // 10 seconds
  recalculationDistance: 100, // meters
  routeRecalculationInterval: 30000, // 30 seconds
  alternativeRouteCount: 2,
};

// Delivery Confirmation Configuration
export const DELIVERY_CONFIG = {
  otpLength: 6,
  photoMaxSize: 5 * 1024 * 1024, // 5MB
  signatureStrokeWidth: 3,
  signatureStrokeColor: '#000000',
};

// Support Configuration
export const SUPPORT_CONFIG = {
  responseTime: {
    low: 24 * 60 * 60 * 1000, // 24 hours
    medium: 12 * 60 * 60 * 1000, // 12 hours
    high: 6 * 60 * 60 * 1000, // 6 hours
    urgent: 2 * 60 * 60 * 1000, // 2 hours
  },
  attachmentMaxSize: 10 * 1024 * 1024, // 10MB
};

// App Configuration
export const APP_CONFIG = {
  appName: 'Driver App',
  version: '1.0.0',
  buildNumber: '1',
  debug: __DEV__,
};

// Theme Colors
export const COLORS = {
  primary: '#007AFF',
  secondary: '#5856D6',
  success: '#34C759',
  warning: '#FF9500',
  error: '#FF3B30',
  info: '#5AC8FA',
  
  background: '#FFFFFF',
  surface: '#F2F2F7',
  card: '#FFFFFF',
  
  text: {
    primary: '#000000',
    secondary: '#8E8E93',
    disabled: '#C7C7CC',
    inverse: '#FFFFFF',
  },
  
  border: '#E5E5EA',
  divider: '#C6C6C8',
  
  // Status colors
  online: '#34C759',
  offline: '#8E8E93',
  busy: '#FF9500',
  away: '#FFCC00',
  
  // Order status colors
  pending: '#FF9500',
  assigned: '#007AFF',
  accepted: '#5856D6',
  picked_up: '#AF52DE',
  in_transit: '#FF2D92',
  delivered: '#34C759',
  cancelled: '#FF3B30',
};

// Font Sizes
export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
};

// Spacing
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// Border Radius
export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 999,
};

// Shadows
export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 8,
  },
};

// Animation Durations
export const ANIMATION = {
  fast: 200,
  normal: 300,
  slow: 500,
};

// Device Configuration
export const DEVICE = {
  width: require('react-native').Dimensions.get('window').width,
  height: require('react-native').Dimensions.get('window').height,
  isTablet: require('react-native').Dimensions.get('window').width > 768,
};

// File Types
export const FILE_TYPES = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'],
  document: ['pdf', 'doc', 'docx', 'txt'],
  video: ['mp4', 'mov', 'avi'],
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  TIMEOUT_ERROR: 'Request timed out. Please try again.',
  UNAUTHORIZED: 'Authentication failed. Please login again.',
  FORBIDDEN: 'Access denied.',
  NOT_FOUND: 'Resource not found.',
  SERVER_ERROR: 'Server error. Please try again later.',
  UNKNOWN_ERROR: 'An unexpected error occurred.',
  LOCATION_ERROR: 'Unable to get your location. Please check permissions.',
  CAMERA_ERROR: 'Unable to access camera. Please check permissions.',
  PERMISSION_DENIED: 'Permission denied.',
  INVALID_INPUT: 'Please check your input.',
  FILE_TOO_LARGE: 'File size is too large.',
  UNSUPPORTED_FILE_TYPE: 'Unsupported file type.',
};

// Success Messages
export const SUCCESS_MESSAGES = {
  ORDER_ACCEPTED: 'Order accepted successfully!',
  ORDER_REJECTED: 'Order rejected.',
  LOCATION_UPDATED: 'Location updated.',
  PROFILE_UPDATED: 'Profile updated successfully.',
  PAYOUT_REQUESTED: 'Payout request submitted.',
  SUPPORT_TICKET_CREATED: 'Support ticket created successfully.',
  OTP_VERIFIED: 'OTP verified successfully.',
  DELIVERY_CONFIRMED: 'Delivery confirmed!',
};

// Validation Rules
export const VALIDATION = {
  email: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
  phone: /^\+?[1-9]\d{1,14}$/,
  password: {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: false,
  },
  otp: /^\d{6}$/,
};

// Local Storage Keys
export const STORAGE_KEYS = {
  USER_TOKEN: '@driver_app:user_token',
  USER_DATA: '@driver_app:user_data',
  DRIVER_LOCATION: '@driver_app:driver_location',
  ORDERS_CACHE: '@driver_app:orders_cache',
  NOTIFICATIONS: '@driver_app:notifications',
  SETTINGS: '@driver_app:settings',
  ONBOARDING_COMPLETED: '@driver_app:onboarding_completed',
  LAST_LOCATION_UPDATE: '@driver_app:last_location_update',
};

// Date Formats
export const DATE_FORMATS = {
  short: 'MMM DD',
  medium: 'MMM DD, YYYY',
  long: 'MMMM DD, YYYY',
  time: 'HH:mm',
  dateTime: 'MMM DD, YYYY HH:mm',
  relative: 'relative',
};

// Distance Units
export const DISTANCE_UNITS = {
  METERS: 'meters',
  KILOMETERS: 'kilometers',
  MILES: 'miles',
};

// Time Units
export const TIME_UNITS = {
  SECONDS: 'seconds',
  MINUTES: 'minutes',
  HOURS: 'hours',
  DAYS: 'days',
};