import io, { Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  SOCKET_URL, 
  SOCKET_OPTIONS, 
  STORAGE_KEYS, 
  ERROR_MESSAGES 
} from '../constants';
import { DriverLocation, Order, Route } from '../types';

type SocketEventCallback = (data: any) => void;

class SocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private eventListeners: Map<string, SocketEventCallback[]> = new Map();

  async connect(): Promise<void> {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.USER_TOKEN);
      
      if (!token) {
        throw new Error('No authentication token found');
      }

      this.socket = io(SOCKET_URL, {
        ...SOCKET_OPTIONS,
        auth: {
          token,
          platform: Platform.OS,
        },
      });

      this.setupEventListeners();
      this.setupConnectionHandlers();

    } catch (error) {
      console.error('Socket connection error:', error);
      throw error;
    }
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('Socket connected');
      this.isConnected = true;
      this.reconnectAttempts = 0;
      
      Toast.show({
        type: 'success',
        text1: 'Connected',
        text2: 'Real-time connection established',
      });

      // Join driver room
      this.joinDriverRoom();
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      this.isConnected = false;
      
      if (reason === 'io server disconnect') {
        // Server disconnected, try to reconnect
        this.reconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.isConnected = false;
      
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => this.reconnect(), 1000 * this.reconnectAttempts);
      } else {
        Toast.show({
          type: 'error',
          text1: 'Connection Failed',
          text2: 'Unable to establish real-time connection',
        });
      }
    });

    // Order assignment events
    this.socket.on('order_assigned', (data: { order: Order; driverId: string }) => {
      console.log('Order assigned:', data);
      this.emit('order_assigned', data);
      
      Toast.show({
        type: 'info',
        text1: 'New Order Assigned',
        text2: `Order #${data.order.id} - Tap to view`,
      });

      // Play notification sound
      this.playNotificationSound();
    });

    this.socket.on('order_updated', (data: { order: Order; changes: any }) => {
      console.log('Order updated:', data);
      this.emit('order_updated', data);
    });

    this.socket.on('order_cancelled', (data: { orderId: string; reason?: string }) => {
      console.log('Order cancelled:', data);
      this.emit('order_cancelled', data);
      
      Toast.show({
        type: 'warning',
        text1: 'Order Cancelled',
        text2: data.reason || 'Order has been cancelled',
      });
    });

    // Route optimization events
    this.socket.on('route_optimized', (data: { route: Route; driverId: string }) => {
      console.log('Route optimized:', data);
      this.emit('route_optimized', data);
      
      Toast.show({
        type: 'success',
        text1: 'Route Optimized',
        text2: `New route with ${data.route.orders.length} orders`,
      });
    });

    this.socket.on('route_updated', (data: { route: Route; updates: any }) => {
      console.log('Route updated:', data);
      this.emit('route_updated', data);
    });

    // Notification events
    this.socket.on('notification', (data: any) => {
      console.log('New notification:', data);
      this.emit('notification', data);
      
      Toast.show({
        type: 'info',
        text1: data.title || 'Notification',
        text2: data.message,
      });
    });

    // Support events
    this.socket.on('support_update', (data: any) => {
      console.log('Support update:', data);
      this.emit('support_update', data);
    });

    // System events
    this.socket.on('system_message', (data: any) => {
      console.log('System message:', data);
      this.emit('system_message', data);
      
      Toast.show({
        type: 'info',
        text1: data.title || 'System Message',
        text2: data.message,
      });
    });

    this.socket.on('earnings_update', (data: any) => {
      console.log('Earnings update:', data);
      this.emit('earnings_update', data);
    });
  }

  private setupConnectionHandlers(): void {
    // Heartbeat to keep connection alive
    setInterval(() => {
      if (this.socket && this.isConnected) {
        this.socket.emit('ping');
      }
    }, 30000); // 30 seconds
  }

  private joinDriverRoom(): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('join_driver_room');
    }
  }

  private reconnect(): void {
    if (this.socket && !this.isConnected && this.reconnectAttempts < this.maxReconnectAttempts) {
      console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      this.socket.connect();
    }
  }

  private emit(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  private playNotificationSound(): void {
    // Implement notification sound
    // You can use expo-av to play a sound file
  }

  // Public methods

  isSocketConnected(): boolean {
    return this.isConnected;
  }

  on(event: string, callback: SocketEventCallback): void {
    const listeners = this.eventListeners.get(event) || [];
    listeners.push(callback);
    this.eventListeners.set(event, listeners);
  }

  off(event: string, callback?: SocketEventCallback): void {
    if (callback) {
      const listeners = this.eventListeners.get(event);
      if (listeners) {
        const index = listeners.indexOf(callback);
        if (index > -1) {
          listeners.splice(index, 1);
        }
      }
    } else {
      this.eventListeners.delete(event);
    }
  }

  // Driver location updates
  sendLocationUpdate(location: DriverLocation): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('location_update', location);
    }
  }

  // Order management
  acceptOrder(orderId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('accept_order', { orderId });
    }
  }

  rejectOrder(orderId: string, reason?: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('reject_order', { orderId, reason });
    }
  }

  updateOrderStatus(orderId: string, status: string, data?: any): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('order_status_update', { orderId, status, data });
    }
  }

  // Route management
  requestRouteOptimization(orderIds: string[]): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('request_route_optimization', { orderIds });
    }
  }

  updateRouteProgress(routeId: string, waypointId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('route_progress_update', { routeId, waypointId });
    }
  }

  // Delivery confirmation
  confirmDelivery(orderId: string, confirmationData: any): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('delivery_confirmation', { orderId, ...confirmationData });
    }
  }

  // Driver status
  updateDriverStatus(isOnline: boolean): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('driver_status_update', { isOnline });
    }
  }

  // Earnings
  requestEarningsUpdate(): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('request_earnings_update');
    }
  }

  // Support
  sendSupportMessage(ticketId: string, message: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('support_message', { ticketId, message });
    }
  }

  // Generic emit method
  emitCustomEvent(event: string, data: any): void {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.eventListeners.clear();
    }
  }

  // Utility methods
  getConnectionState(): 'connected' | 'connecting' | 'disconnected' {
    if (!this.socket) return 'disconnected';
    
    if (this.isConnected) return 'connected';
    if (this.reconnectAttempts > 0) return 'connecting';
    return 'disconnected';
  }

  // Force reconnection
  reconnectNow(): void {
    if (this.socket) {
      this.disconnect();
    }
    this.reconnectAttempts = 0;
    this.connect().catch(error => {
      console.error('Reconnection failed:', error);
    });
  }
}

export const socketService = new SocketService();
export default socketService;