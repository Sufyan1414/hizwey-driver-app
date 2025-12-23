import axios, { AxiosInstance, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import { 
  API_BASE_URL, 
  API_TIMEOUT, 
  ERROR_MESSAGES, 
  STORAGE_KEYS 
} from '../constants';
import { 
  ApiResponse, 
  Driver, 
  Order, 
  Earnings, 
  SupportTicket, 
  Wallet,
  Transaction,
  PayoutRequest,
  PaginatedResponse 
} from '../types';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: API_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.api.interceptors.request.use(
      async (config) => {
        const token = await this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response: AxiosResponse) => response,
      async (error) => {
        if (error.response?.status === 401) {
          await this.clearToken();
          // Navigate to login screen
        }
        
        if (error.response?.status >= 500) {
          Toast.show({
            type: 'error',
            text1: 'Server Error',
            text2: ERROR_MESSAGES.SERVER_ERROR,
          });
        }

        return Promise.reject(error);
      }
    );
  }

  private async getToken(): Promise<string | null> {
    return await AsyncStorage.getItem(STORAGE_KEYS.USER_TOKEN);
  }

  private async setToken(token: string): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_TOKEN, token);
  }

  private async clearToken(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.USER_TOKEN);
  }

  // Authentication
  async login(email: string, password: string): Promise<ApiResponse<{ driver: Driver; token: string }>> {
    const response = await this.api.post('/auth/login', { email, password });
    if (response.data.success && response.data.data?.token) {
      await this.setToken(response.data.data.token);
    }
    return response.data;
  }

  async register(driverData: any): Promise<ApiResponse<{ driver: Driver; token: string }>> {
    const response = await this.api.post('/auth/register', driverData);
    if (response.data.success && response.data.data?.token) {
      await this.setToken(response.data.data.token);
    }
    return response.data;
  }

  async logout(): Promise<void> {
    await this.clearToken();
    await this.api.post('/auth/logout');
  }

  async refreshToken(): Promise<ApiResponse<{ token: string }>> {
    const response = await this.api.post('/auth/refresh');
    if (response.data.success && response.data.data?.token) {
      await this.setToken(response.data.data.token);
    }
    return response.data;
  }

  // Driver Profile
  async getDriverProfile(): Promise<ApiResponse<Driver>> {
    const response = await this.api.get('/driver/profile');
    return response.data;
  }

  async updateDriverProfile(driverData: Partial<Driver>): Promise<ApiResponse<Driver>> {
    const response = await this.api.put('/driver/profile', driverData);
    return response.data;
  }

  async updateDriverLocation(location: any): Promise<ApiResponse> {
    const response = await this.api.put('/driver/location', location);
    return response.data;
  }

  async toggleDriverStatus(isOnline: boolean): Promise<ApiResponse> {
    const response = await this.api.put('/driver/status', { isOnline });
    return response.data;
  }

  // Orders
  async getAssignedOrders(): Promise<ApiResponse<Order[]>> {
    const response = await this.api.get('/orders/assigned');
    return response.data;
  }

  async getActiveOrders(): Promise<ApiResponse<Order[]>> {
    const response = await this.api.get('/orders/active');
    return response.data;
  }

  async acceptOrder(orderId: string): Promise<ApiResponse<Order>> {
    const response = await this.api.post(`/orders/${orderId}/accept`);
    return response.data;
  }

  async rejectOrder(orderId: string): Promise<ApiResponse> {
    const response = await this.api.post(`/orders/${orderId}/reject`);
    return response.data;
  }

  async updateOrderStatus(orderId: string, status: string, data?: any): Promise<ApiResponse<Order>> {
    const response = await this.api.put(`/orders/${orderId}/status`, { status, ...data });
    return response.data;
  }

  async getOrderDetails(orderId: string): Promise<ApiResponse<Order>> {
    const response = await this.api.get(`/orders/${orderId}`);
    return response.data;
  }

  // Route Optimization
  async optimizeRoute(orderIds: string[]): Promise<ApiResponse> {
    const response = await this.api.post('/routes/optimize', { orderIds });
    return response.data;
  }

  async getOptimizedRoute(orderIds: string[]): Promise<ApiResponse> {
    const response = await this.api.post('/routes/optimized', { orderIds });
    return response.data;
  }

  async updateRouteProgress(routeId: string, waypointId: string): Promise<ApiResponse> {
    const response = await this.api.put(`/routes/${routeId}/progress`, { waypointId });
    return response.data;
  }

  // Delivery Confirmation
  async confirmDelivery(orderId: string, confirmationData: any): Promise<ApiResponse> {
    const response = await this.api.post(`/orders/${orderId}/confirm`, confirmationData);
    return response.data;
  }

  async uploadDeliveryPhoto(orderId: string, photoUri: string): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('photo', {
      uri: photoUri,
      type: 'image/jpeg',
      name: `delivery_${orderId}_${Date.now()}.jpg`,
    } as any);

    const response = await this.api.post(`/orders/${orderId}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async verifyOTP(orderId: string, otp: string): Promise<ApiResponse> {
    const response = await this.api.post(`/orders/${orderId}/verify-otp`, { otp });
    return response.data;
  }

  // Earnings
  async getEarnings(period?: string): Promise<ApiResponse<Earnings>> {
    const params = period ? { period } : {};
    const response = await this.api.get('/earnings', { params });
    return response.data;
  }

  async getEarningsHistory(page: number = 1, limit: number = 20): Promise<ApiResponse<PaginatedResponse<Transaction>>> {
    const response = await this.api.get('/earnings/history', {
      params: { page, limit }
    });
    return response.data;
  }

  // Wallet & Payout
  async getWallet(): Promise<ApiResponse<Wallet>> {
    const response = await this.api.get('/wallet');
    return response.data;
  }

  async requestPayout(payoutRequest: PayoutRequest): Promise<ApiResponse> {
    const response = await this.api.post('/wallet/payout', payoutRequest);
    return response.data;
  }

  async getPayoutHistory(page: number = 1, limit: number = 20): Promise<ApiResponse<PaginatedResponse<Transaction>>> {
    const response = await this.api.get('/wallet/payouts', {
      params: { page, limit }
    });
    return response.data;
  }

  async addPayoutMethod(payoutMethodData: any): Promise<ApiResponse> {
    const response = await this.api.post('/wallet/payout-methods', payoutMethodData);
    return response.data;
  }

  async getPayoutMethods(): Promise<ApiResponse> {
    const response = await this.api.get('/wallet/payout-methods');
    return response.data;
  }

  // Support
  async createSupportTicket(ticketData: any): Promise<ApiResponse<SupportTicket>> {
    const response = await this.api.post('/support/tickets', ticketData);
    return response.data;
  }

  async getSupportTickets(): Promise<ApiResponse<SupportTicket[]>> {
    const response = await this.api.get('/support/tickets');
    return response.data;
  }

  async getSupportTicket(ticketId: string): Promise<ApiResponse<SupportTicket>> {
    const response = await this.api.get(`/support/tickets/${ticketId}`);
    return response.data;
  }

  async replyToSupportTicket(ticketId: string, message: string, attachments?: string[]): Promise<ApiResponse> {
    const response = await this.api.post(`/support/tickets/${ticketId}/reply`, {
      message,
      attachments,
    });
    return response.data;
  }

  // Notifications
  async getNotifications(page: number = 1, limit: number = 20): Promise<ApiResponse<PaginatedResponse<any>>> {
    const response = await this.api.get('/notifications', {
      params: { page, limit }
    });
    return response.data;
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse> {
    const response = await this.api.put(`/notifications/${notificationId}/read`);
    return response.data;
  }

  // Statistics
  async getDriverStats(period?: string): Promise<ApiResponse> {
    const params = period ? { period } : {};
    const response = await this.api.get('/driver/stats', { params });
    return response.data;
  }

  // Upload utility
  async uploadFile(uri: string, fileType: 'profile' | 'document' | 'delivery'): Promise<ApiResponse<{ url: string }>> {
    const formData = new FormData();
    formData.append('file', {
      uri,
      type: fileType === 'profile' ? 'image/jpeg' : 'application/pdf',
      name: `${fileType}_${Date.now()}.${fileType === 'profile' ? 'jpg' : 'pdf'}`,
    } as any);

    formData.append('type', fileType);

    const response = await this.api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;