import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  API_BASE_URL, 
  STORAGE_KEYS 
} from '../../constants';
import { 
  Driver, 
  Order, 
  Earnings, 
  SupportTicket, 
  Wallet,
  Transaction,
  ApiResponse,
  PaginatedResponse,
  DriverLocation,
  Route,
  PayoutRequest,
  PayoutMethod,
  Notification,
  DriverStats
} from '../../types';

// Extended types for API
type CreateSupportTicketData = {
  category: string;
  priority: string;
  title: string;
  description: string;
  attachments?: string[];
};

type PayoutMethodData = {
  type: string;
  details: any;
  isDefault: boolean;
};

const baseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: async (headers) => {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.USER_TOKEN);
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: [
    'Driver', 
    'Orders', 
    'Earnings', 
    'Wallet', 
    'SupportTickets', 
    'Notifications',
    'Route'
  ],
  endpoints: (builder) => ({
    // Driver endpoints
    getDriverProfile: builder.query<Driver, void>({
      query: () => '/driver/profile',
      providesTags: ['Driver'],
    }),
    
    updateDriverProfile: builder.mutation<Driver, Partial<Driver>>({
      query: (data) => ({
        url: '/driver/profile',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Driver'],
    }),
    
    updateDriverLocation: builder.mutation<DriverLocation, DriverLocation>({
      query: (data) => ({
        url: '/driver/location',
        method: 'PUT',
        body: data,
      }),
    }),
    
    toggleDriverStatus: builder.mutation<{ isOnline: boolean }, { isOnline: boolean }>({
      query: (data) => ({
        url: '/driver/status',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Driver'],
    }),

    // Order endpoints
    getAssignedOrders: builder.query<Order[], void>({
      query: () => '/orders/assigned',
      providesTags: ['Orders'],
      pollingInterval: 30000, // Poll every 30 seconds
    }),
    
    getActiveOrders: builder.query<Order[], void>({
      query: () => '/orders/active',
      providesTags: ['Orders'],
    }),
    
    getOrderDetails: builder.query<Order, string>({
      query: (orderId) => `/orders/${orderId}`,
      providesTags: (result, error, orderId) => [{ type: 'Orders', id: orderId }],
    }),
    
    acceptOrder: builder.mutation<Order, string>({
      query: (orderId) => ({
        url: `/orders/${orderId}/accept`,
        method: 'POST',
      }),
      invalidatesTags: ['Orders'],
    }),
    
    rejectOrder: builder.mutation<ApiResponse, { orderId: string; reason?: string }>({
      query: ({ orderId, reason }) => ({
        url: `/orders/${orderId}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['Orders'],
    }),
    
    updateOrderStatus: builder.mutation<Order, { orderId: string; status: string; data?: any }>({
      query: ({ orderId, status, data }) => ({
        url: `/orders/${orderId}/status`,
        method: 'PUT',
        body: { status, ...data },
      }),
      invalidatesTags: (result, error, { orderId }) => [
        { type: 'Orders', id: orderId },
        'Orders',
      ],
    }),

    // Route endpoints
    optimizeRoute: builder.mutation<Route, string[]>({
      query: (orderIds) => ({
        url: '/routes/optimize',
        method: 'POST',
        body: { orderIds },
      }),
      invalidatesTags: ['Route'],
    }),
    
    getOptimizedRoute: builder.query<Route, string[]>({
      query: (orderIds) => ({
        url: '/routes/optimized',
        method: 'POST',
        body: { orderIds },
      }),
      providesTags: ['Route'],
    }),

    // Delivery confirmation endpoints
    confirmDelivery: builder.mutation<ApiResponse, { orderId: string; confirmationData: any }>({
      query: ({ orderId, confirmationData }) => ({
        url: `/orders/${orderId}/confirm`,
        method: 'POST',
        body: confirmationData,
      }),
      invalidatesTags: (result, error, { orderId }) => [
        { type: 'Orders', id: orderId },
        'Orders',
      ],
    }),
    
    uploadDeliveryPhoto: builder.mutation<ApiResponse, { orderId: string; photoUri: string }>({
      query: ({ orderId, photoUri }) => {
        const formData = new FormData();
        formData.append('photo', {
          uri: photoUri,
          type: 'image/jpeg',
          name: `delivery_${orderId}_${Date.now()}.jpg`,
        } as any);

        return {
          url: `/orders/${orderId}/photo`,
          method: 'POST',
          body: formData,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        };
      },
    }),
    
    verifyOTP: builder.mutation<ApiResponse, { orderId: string; otp: string }>({
      query: ({ orderId, otp }) => ({
        url: `/orders/${orderId}/verify-otp`,
        method: 'POST',
        body: { otp },
      }),
    }),

    // Earnings endpoints
    getEarnings: builder.query<Earnings, { period?: string } | void>({
      query: (params) => ({
        url: '/earnings',
        params: params || {},
      }),
      providesTags: ['Earnings'],
      pollingInterval: 60000, // Poll every minute
    }),
    
    getEarningsHistory: builder.query<PaginatedResponse<Transaction>, { page?: number; limit?: number }>({
      query: (params) => ({
        url: '/earnings/history',
        params: params || {},
      }),
      providesTags: ['Earnings'],
    }),

    // Wallet endpoints
    getWallet: builder.query<Wallet, void>({
      query: () => '/wallet',
      providesTags: ['Wallet'],
      pollingInterval: 300000, // Poll every 5 minutes
    }),
    
    requestPayout: builder.mutation<ApiResponse, PayoutRequest>({
      query: (data) => ({
        url: '/wallet/payout',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Wallet', 'Earnings'],
    }),
    
    getPayoutHistory: builder.query<PaginatedResponse<Transaction>, { page?: number; limit?: number }>({
      query: (params) => ({
        url: '/wallet/payouts',
        params: params || {},
      }),
      providesTags: ['Wallet'],
    }),
    
    getPayoutMethods: builder.query<PayoutMethod[], void>({
      query: () => '/wallet/payout-methods',
      providesTags: ['Wallet'],
    }),
    
    addPayoutMethod: builder.mutation<PayoutMethod, PayoutMethodData>({
      query: (data) => ({
        url: '/wallet/payout-methods',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Wallet'],
    }),

    // Support endpoints
    createSupportTicket: builder.mutation<SupportTicket, CreateSupportTicketData>({
      query: (data) => ({
        url: '/support/tickets',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    
    getSupportTickets: builder.query<SupportTicket[], void>({
      query: () => '/support/tickets',
      providesTags: ['SupportTickets'],
    }),
    
    getSupportTicket: builder.query<SupportTicket, string>({
      query: (ticketId) => `/support/tickets/${ticketId}`,
      providesTags: (result, error, ticketId) => [{ type: 'SupportTickets', id: ticketId }],
    }),
    
    replyToSupportTicket: builder.mutation<SupportTicket, { ticketId: string; message: string; attachments?: string[] }>({
      query: ({ ticketId, message, attachments }) => ({
        url: `/support/tickets/${ticketId}/reply`,
        method: 'POST',
        body: { message, attachments },
      }),
      invalidatesTags: (result, error, { ticketId }) => [
        { type: 'SupportTickets', id: ticketId },
        'SupportTickets',
      ],
    }),

    // Notifications endpoints
    getNotifications: builder.query<PaginatedResponse<Notification>, { page?: number; limit?: number }>({
      query: (params) => ({
        url: '/notifications',
        params: params || {},
      }),
      providesTags: ['Notifications'],
    }),
    
    markNotificationAsRead: builder.mutation<ApiResponse, string>({
      query: (notificationId) => ({
        url: `/notifications/${notificationId}/read`,
        method: 'PUT',
      }),
      invalidatesTags: ['Notifications'],
    }),

    // Statistics endpoints
    getDriverStats: builder.query<DriverStats, { period?: string } | void>({
      query: (params) => ({
        url: '/driver/stats',
        params: params || {},
      }),
    }),
  }),
});

export const {
  // Driver hooks
  useGetDriverProfileQuery,
  useUpdateDriverProfileMutation,
  useUpdateDriverLocationMutation,
  useToggleDriverStatusMutation,
  
  // Order hooks
  useGetAssignedOrdersQuery,
  useGetActiveOrdersQuery,
  useGetOrderDetailsQuery,
  useAcceptOrderMutation,
  useRejectOrderMutation,
  useUpdateOrderStatusMutation,
  
  // Route hooks
  useOptimizeRouteMutation,
  useGetOptimizedRouteQuery,
  
  // Delivery hooks
  useConfirmDeliveryMutation,
  useUploadDeliveryPhotoMutation,
  useVerifyOTPMutation,
  
  // Earnings hooks
  useGetEarningsQuery,
  useGetEarningsHistoryQuery,
  
  // Wallet hooks
  useGetWalletQuery,
  useRequestPayoutMutation,
  useGetPayoutHistoryQuery,
  useGetPayoutMethodsQuery,
  useAddPayoutMethodMutation,
  
  // Support hooks
  useCreateSupportTicketMutation,
  useGetSupportTicketsQuery,
  useGetSupportTicketQuery,
  useReplyToSupportTicketMutation,
  
  // Notifications hooks
  useGetNotificationsQuery,
  useMarkNotificationAsReadMutation,
  
  // Stats hooks
  useGetDriverStatsQuery,
} = apiSlice;