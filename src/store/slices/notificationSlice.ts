import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Notification, SupportTicket } from '../../types';

interface NotificationState {
  notifications: Notification[];
  supportTickets: SupportTicket[];
  isLoading: boolean;
  error: string | null;
  unreadCount: number;
  lastSync: string | null;
  settings: {
    orderNotifications: boolean;
    earningsNotifications: boolean;
    supportNotifications: boolean;
    systemNotifications: boolean;
    soundEnabled: boolean;
    vibrationEnabled: boolean;
  };
}

const initialState: NotificationState = {
  notifications: [],
  supportTickets: [],
  isLoading: false,
  error: null,
  unreadCount: 0,
  lastSync: null,
  settings: {
    orderNotifications: true,
    earningsNotifications: true,
    supportNotifications: true,
    systemNotifications: true,
    soundEnabled: true,
    vibrationEnabled: true,
  },
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // Notification actions
    setNotifications: (state, action: PayloadAction<Notification[]>) => {
      state.notifications = action.payload;
      state.unreadCount = action.payload.filter(n => !n.read).length;
      state.lastSync = new Date().toISOString();
    },
    
    addNotification: (state, action: PayloadAction<Notification>) => {
      state.notifications.unshift(action.payload); // Add to beginning
      if (!action.payload.read) {
        state.unreadCount += 1;
      }
    },
    
    markAsRead: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification && !notification.read) {
        notification.read = true;
        state.unreadCount -= 1;
      }
    },
    
    markAllAsRead: (state) => {
      state.notifications.forEach(notification => {
        notification.read = true;
      });
      state.unreadCount = 0;
    },
    
    removeNotification: (state, action: PayloadAction<string>) => {
      const index = state.notifications.findIndex(n => n.id === action.payload);
      if (index !== -1) {
        const notification = state.notifications[index];
        if (!notification.read) {
          state.unreadCount -= 1;
        }
        state.notifications.splice(index, 1);
      }
    },
    
    clearNotifications: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
    },
    
    // Support ticket actions
    setSupportTickets: (state, action: PayloadAction<SupportTicket[]>) => {
      state.supportTickets = action.payload;
    },
    
    addSupportTicket: (state, action: PayloadAction<SupportTicket>) => {
      const exists = state.supportTickets.find(ticket => ticket.id === action.payload.id);
      if (!exists) {
        state.supportTickets.unshift(action.payload);
      }
    },
    
    updateSupportTicket: (state, action: PayloadAction<SupportTicket>) => {
      const index = state.supportTickets.findIndex(ticket => ticket.id === action.payload.id);
      if (index !== -1) {
        state.supportTickets[index] = action.payload;
      }
    },
    
    addSupportMessage: (state, action: PayloadAction<{ ticketId: string; message: any }>) => {
      const { ticketId, message } = action.payload;
      const ticket = state.supportTickets.find(t => t.id === ticketId);
      if (ticket) {
        ticket.messages.push(message);
        ticket.updatedAt = new Date().toISOString();
      }
    },
    
    // Settings actions
    updateNotificationSettings: (state, action: PayloadAction<Partial<NotificationState['settings']>>) => {
      state.settings = { ...state.settings, ...action.payload };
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
    
    // Sync actions
    setLastSync: (state, action: PayloadAction<string>) => {
      state.lastSync = action.payload;
    },
    
    // Reset actions
    reset: (state) => {
      return {
        ...initialState,
        settings: state.settings, // Preserve settings
      };
    },
    
    clearSupportTickets: (state) => {
      state.supportTickets = [];
    },
  },
});

export const {
  setNotifications,
  addNotification,
  markAsRead,
  markAllAsRead,
  removeNotification,
  clearNotifications,
  setSupportTickets,
  addSupportTicket,
  updateSupportTicket,
  addSupportMessage,
  updateNotificationSettings,
  setLoading,
  setError,
  clearError,
  setLastSync,
  reset: resetNotifications,
  clearSupportTickets,
} = notificationSlice.actions;

export default notificationSlice.reducer;

// Selectors
export const selectNotifications = (state: { notifications: NotificationState }) => state.notifications.notifications;
export const selectSupportTickets = (state: { notifications: NotificationState }) => state.notifications.supportTickets;
export const selectUnreadCount = (state: { notifications: NotificationState }) => state.notifications.unreadCount;
export const selectNotificationsLoading = (state: { notifications: NotificationState }) => state.notifications.isLoading;
export const selectNotificationsError = (state: { notifications: NotificationState }) => state.notifications.error;
export const selectNotificationSettings = (state: { notifications: NotificationState }) => state.notifications.settings;
export const selectLastSync = (state: { notifications: NotificationState }) => state.notifications.lastSync;

// Complex selectors
export const selectUnreadNotifications = (state: { notifications: NotificationState }) =>
  state.notifications.notifications.filter(n => !n.read);

export const selectRecentNotifications = (state: { notifications: NotificationState }, hours: number = 24) => {
  const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  return state.notifications.notifications.filter(n => n.timestamp > cutoffTime);
};

export const selectNotificationsByType = (state: { notifications: NotificationState }, type: string) =>
  state.notifications.notifications.filter(n => n.type === type);

export const selectOpenSupportTickets = (state: { notifications: NotificationState }) =>
  state.notifications.supportTickets.filter(ticket => 
    ['open', 'in_progress'].includes(ticket.status)
  );

export const selectSupportTicketById = (state: { notifications: NotificationState }, ticketId: string) =>
  state.notifications.supportTickets.find(ticket => ticket.id === ticketId);

export const selectNotificationStats = (state: { notifications: NotificationState }) => {
  const notifications = state.notifications.notifications;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  return {
    total: notifications.length,
    unread: state.notifications.unreadCount,
    today: notifications.filter(n => n.timestamp >= today.toISOString()).length,
    thisWeek: notifications.filter(n => n.timestamp >= thisWeek.toISOString()).length,
    orderNotifications: notifications.filter(n => n.type === 'order_assigned').length,
    earningsNotifications: notifications.filter(n => n.type === 'payment_received').length,
    supportTickets: state.notifications.supportTickets.length,
    openTickets: state.notifications.supportTickets.filter(t => 
      ['open', 'in_progress'].includes(t.status)
    ).length,
  };
};