import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Order, OrderStatus } from '../../types';

interface OrderState {
  assignedOrders: Order[];
  activeOrders: Order[];
  selectedOrder: Order | null;
  isLoading: boolean;
  error: string | null;
  acceptanceTimeout: number;
  lastUpdate: string | null;
  route: Order[]; // Current optimized route
  currentWaypointIndex: number;
  autoAcceptTimer: NodeJS.Timeout | null;
}

const initialState: OrderState = {
  assignedOrders: [],
  activeOrders: [],
  selectedOrder: null,
  isLoading: false,
  error: null,
  acceptanceTimeout: 60, // 60 seconds
  lastUpdate: null,
  route: [],
  currentWaypointIndex: 0,
  autoAcceptTimer: null,
};

const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    // Assignment actions
    setAssignedOrders: (state, action: PayloadAction<Order[]>) => {
      state.assignedOrders = action.payload;
      state.lastUpdate = new Date().toISOString();
    },
    
    addAssignedOrder: (state, action: PayloadAction<Order>) => {
      const exists = state.assignedOrders.find(order => order.id === action.payload.id);
      if (!exists) {
        state.assignedOrders.push(action.payload);
        state.lastUpdate = new Date().toISOString();
      }
    },
    
    removeAssignedOrder: (state, action: PayloadAction<string>) => {
      state.assignedOrders = state.assignedOrders.filter(order => order.id !== action.payload);
      state.lastUpdate = new Date().toISOString();
    },
    
    // Active order actions
    setActiveOrders: (state, action: PayloadAction<Order[]>) => {
      state.activeOrders = action.payload;
    },
    
    addActiveOrder: (state, action: PayloadAction<Order>) => {
      const exists = state.activeOrders.find(order => order.id === action.payload.id);
      if (!exists) {
        state.activeOrders.push(action.payload);
      }
    },
    
    updateActiveOrder: (state, action: PayloadAction<{ orderId: string; updates: Partial<Order> }>) => {
      const { orderId, updates } = action.payload;
      const orderIndex = state.activeOrders.findIndex(order => order.id === orderId);
      
      if (orderIndex !== -1) {
        state.activeOrders[orderIndex] = { 
          ...state.activeOrders[orderIndex], 
          ...updates,
          updatedAt: new Date().toISOString()
        };
      }
      
      // Update in assigned orders as well
      const assignedIndex = state.assignedOrders.findIndex(order => order.id === orderId);
      if (assignedIndex !== -1) {
        state.assignedOrders[assignedIndex] = { 
          ...state.assignedOrders[assignedIndex], 
          ...updates,
          updatedAt: new Date().toISOString()
        };
      }
    },
    
    removeActiveOrder: (state, action: PayloadAction<string>) => {
      state.activeOrders = state.activeOrders.filter(order => order.id !== action.payload);
    },
    
    // Selection actions
    selectOrder: (state, action: PayloadAction<Order | null>) => {
      state.selectedOrder = action.payload;
    },
    
    // Status actions
    updateOrderStatus: (state, action: PayloadAction<{ orderId: string; status: OrderStatus }>) => {
      const { orderId, status } = action.payload;
      
      // Update in active orders
      const activeIndex = state.activeOrders.findIndex(order => order.id === orderId);
      if (activeIndex !== -1) {
        state.activeOrders[activeIndex].status = status;
        state.activeOrders[activeIndex].updatedAt = new Date().toISOString();
      }
      
      // Update in assigned orders
      const assignedIndex = state.assignedOrders.findIndex(order => order.id === orderId);
      if (assignedIndex !== -1) {
        state.assignedOrders[assignedIndex].status = status;
        state.assignedOrders[assignedIndex].updatedAt = new Date().toISOString();
      }
      
      // Update selected order
      if (state.selectedOrder?.id === orderId) {
        state.selectedOrder.status = status;
        state.selectedOrder.updatedAt = new Date().toISOString();
      }
    },
    
    // Route actions
    setRoute: (state, action: PayloadAction<Order[]>) => {
      state.route = action.payload;
      state.currentWaypointIndex = 0;
    },
    
    setCurrentWaypoint: (state, action: PayloadAction<number>) => {
      state.currentWaypointIndex = action.payload;
    },
    
    advanceWaypoint: (state) => {
      if (state.currentWaypointIndex < state.route.length - 1) {
        state.currentWaypointIndex += 1;
      }
    },
    
    resetRoute: (state) => {
      state.route = [];
      state.currentWaypointIndex = 0;
    },
    
    // Acceptance timeout actions
    setAcceptanceTimeout: (state, action: PayloadAction<number>) => {
      state.acceptanceTimeout = action.payload;
    },
    
    startAutoAcceptTimer: (state, action: PayloadAction<{ orderId: string; callback: () => void }>) => {
      // Clear existing timer
      if (state.autoAcceptTimer) {
        clearTimeout(state.autoAcceptTimer);
      }
      
      // Set new timer
      state.autoAcceptTimer = setTimeout(() => {
        action.payload.callback();
      }, state.acceptanceTimeout * 1000);
    },
    
    clearAutoAcceptTimer: (state) => {
      if (state.autoAcceptTimer) {
        clearTimeout(state.autoAcceptTimer);
        state.autoAcceptTimer = null;
      }
    },
    
    // Loading and error states
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    
    clearError: (state) => {
      state.error = null;
    },
    
    // Update timestamp
    setLastUpdate: (state, action: PayloadAction<string>) => {
      state.lastUpdate = action.payload;
    },
    
    // Reset actions
    reset: (state) => {
      return {
        ...initialState,
        acceptanceTimeout: state.acceptanceTimeout, // Preserve timeout setting
      };
    },
    
    clearOrders: (state) => {
      state.assignedOrders = [];
      state.activeOrders = [];
      state.selectedOrder = null;
      state.route = [];
      state.currentWaypointIndex = 0;
    },
  },
});

export const {
  setAssignedOrders,
  addAssignedOrder,
  removeAssignedOrder,
  setActiveOrders,
  addActiveOrder,
  updateActiveOrder,
  removeActiveOrder,
  selectOrder,
  updateOrderStatus,
  setRoute,
  setCurrentWaypoint,
  advanceWaypoint,
  resetRoute,
  setAcceptanceTimeout,
  startAutoAcceptTimer,
  clearAutoAcceptTimer,
  setLoading,
  setError,
  clearError,
  setLastUpdate,
  reset: resetOrders,
  clearOrders,
} = orderSlice.actions;

export default orderSlice.reducer;

// Selectors
export const selectAssignedOrders = (state: { orders: OrderState }) => state.orders.assignedOrders;
export const selectActiveOrders = (state: { orders: OrderState }) => state.orders.activeOrders;
export const selectSelectedOrder = (state: { orders: OrderState }) => state.orders.selectedOrder;
export const selectCurrentRoute = (state: { orders: OrderState }) => state.orders.route;
export const selectCurrentWaypointIndex = (state: { orders: OrderState }) => state.orders.currentWaypointIndex;
export const selectCurrentWaypoint = (state: { orders: OrderState }) => 
  state.orders.route[state.orders.currentWaypointIndex] || null;
export const selectOrderById = (state: { orders: OrderState }, orderId: string) =>
  state.orders.assignedOrders.find(order => order.id === orderId) ||
  state.orders.activeOrders.find(order => order.id === orderId);
export const selectOrdersLoading = (state: { orders: OrderState }) => state.orders.isLoading;
export const selectOrdersError = (state: { orders: OrderState }) => state.orders.error;
export const selectLastUpdate = (state: { orders: OrderState }) => state.orders.lastUpdate;
export const selectAcceptanceTimeout = (state: { orders: OrderState }) => state.orders.acceptanceTimeout;

// Complex selectors
export const selectPendingOrders = (state: { orders: OrderState }) => 
  state.orders.assignedOrders.filter(order => order.status === 'pending');

export const selectActiveDeliveryOrders = (state: { orders: OrderState }) =>
  state.orders.activeOrders.filter(order => 
    ['accepted', 'picked_up', 'in_transit'].includes(order.status)
  );

export const selectOrderStats = (state: { orders: OrderState }) => {
  const assigned = state.orders.assignedOrders.length;
  const active = state.orders.activeOrders.length;
  const todayCompleted = state.orders.activeOrders.filter(
    order => order.status === 'delivered'
  ).length;
  
  return { assigned, active, todayCompleted };
};