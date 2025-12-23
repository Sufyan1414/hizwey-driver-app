import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useGetDriverProfileQuery, useToggleDriverStatusMutation } from '../../store/slices/apiSlice';
import { setOnlineStatus } from '../../store/slices/driverSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { Order, DriverLocation } from '../../types';
import { locationService } from '../../services/locationService';
import { socketService } from '../../services/socketService';

const { width } = Dimensions.get('window');

interface DashboardStats {
  assignedOrders: number;
  activeOrders: number;
  todayEarnings: number;
  totalDeliveries: number;
  averageRating: number;
  onTimeRate: number;
}

const DashboardScreen: React.FC = () => {
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    assignedOrders: 0,
    activeOrders: 0,
    todayEarnings: 0,
    totalDeliveries: 0,
    averageRating: 0,
    onTimeRate: 0,
  });

  // Redux selectors
  const driverProfile = useSelector((state: RootState) => state.driver.profile);
  const isOnline = useSelector((state: RootState) => state.driver.isOnline);
  const assignedOrders = useSelector((state: RootState) => state.orders.assignedOrders);
  const activeOrders = useSelector((state: RootState) => state.orders.activeOrders);
  const currentLocation = useSelector((state: RootState) => state.location.currentLocation);

  // API hooks
  const { data: profileData, refetch: refetchProfile } = useGetDriverProfileQuery();
  const [toggleStatus] = useToggleDriverStatusMutation();

  useEffect(() => {
    if (profileData) {
      dispatch(setOnlineStatus(profileData.isOnline));
      updateDashboardStats();
    }
  }, [profileData, assignedOrders, activeOrders]);

  useEffect(() => {
    updateDashboardStats();
  }, [assignedOrders, activeOrders]);

  const updateDashboardStats = () => {
    setDashboardStats({
      assignedOrders: assignedOrders.length,
      activeOrders: activeOrders.filter(order => 
        ['accepted', 'picked_up', 'in_transit'].includes(order.status)
      ).length,
      todayEarnings: 0, // This would come from earnings API
      totalDeliveries: driverProfile?.totalDeliveries || 0,
      averageRating: driverProfile?.rating || 0,
      onTimeRate: 95, // This would be calculated from completed orders
    });
  };

  const handleToggleStatus = async () => {
    try {
      const newStatus = !isOnline;
      await toggleStatus({ isOnline: newStatus });
      
      if (newStatus) {
        // Going online - start services
        await locationService.startLocationTracking();
        socketService.updateDriverStatus(true);
      } else {
        // Going offline - stop services
        await locationService.stopLocationTracking();
        socketService.updateDriverStatus(false);
      }
      
    } catch (error) {
      console.error('Error toggling driver status:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchProfile(),
        // Add other refresh calls here
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const renderStatusCard = () => (
    <View style={[styles.card, styles.statusCard]}>
      <View style={styles.statusHeader}>
        <Text style={styles.statusTitle}>Status</Text>
        <TouchableOpacity
          style={[styles.statusToggle, isOnline ? styles.statusOnline : styles.statusOffline]}
          onPress={handleToggleStatus}
          activeOpacity={0.8}
        >
          <Icon 
            name={isOnline ? 'toggle-on' : 'toggle-off'} 
            size={32} 
            color={isOnline ? COLORS.success : COLORS.text.disabled} 
          />
        </TouchableOpacity>
      </View>
      <View style={styles.statusInfo}>
        <View style={[styles.statusIndicator, isOnline ? styles.indicatorOnline : styles.indicatorOffline]} />
        <Text style={[styles.statusText, isOnline ? styles.textOnline : styles.textOffline]}>
          {isOnline ? 'Online' : 'Offline'}
        </Text>
      </View>
      {currentLocation && (
        <Text style={styles.locationText}>
          Last update: {new Date(currentLocation.timestamp).toLocaleTimeString()}
        </Text>
      )}
    </View>
  );

  const renderStatsCard = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Today's Performance</Text>
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{dashboardStats.assignedOrders}</Text>
          <Text style={styles.statLabel}>Assigned</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{dashboardStats.activeOrders}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>${dashboardStats.todayEarnings.toFixed(2)}</Text>
          <Text style={styles.statLabel}>Earnings</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{dashboardStats.averageRating.toFixed(1)}</Text>
          <Text style={styles.statLabel}>Rating</Text>
        </View>
      </View>
    </View>
  );

  const renderOrdersCard = () => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Active Orders</Text>
        <TouchableOpacity>
          <Text style={styles.viewAllText}>View All</Text>
        </TouchableOpacity>
      </View>
      
      {activeOrders.length > 0 ? (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.ordersScroll}
        >
          {activeOrders.slice(0, 3).map((order) => (
            <TouchableOpacity key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderId}>#{order.id}</Text>
                <View style={[styles.orderStatus, getStatusStyle(order.status)]}>
                  <Text style={[styles.orderStatusText, getStatusTextStyle(order.status)]}>
                    {order.status.replace('_', ' ').toUpperCase()}
                  </Text>
                </View>
              </View>
              <Text style={styles.orderAddress}>
                {order.deliveryAddress.street}, {order.deliveryAddress.city}
              </Text>
              <Text style={styles.orderEarnings}>
                ${order.deliveryFee.toFixed(2)} + tip
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyOrders}>
          <Icon name="assignment" size={48} color={COLORS.text.disabled} />
          <Text style={styles.emptyText}>No active orders</Text>
        </View>
      )}
    </View>
  );

  const renderQuickActions = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Quick Actions</Text>
      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.actionButton}>
          <Icon name="navigation" size={24} color={COLORS.primary} />
          <Text style={styles.actionText}>Navigate</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Icon name="support-agent" size={24} color={COLORS.primary} />
          <Text style={styles.actionText}>Support</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Icon name="account-balance-wallet" size={24} color={COLORS.primary} />
          <Text style={styles.actionText}>Wallet</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Icon name="settings" size={24} color={COLORS.primary} />
          <Text style={styles.actionText}>Settings</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const getStatusStyle = (status: string) => {
    const statusStyles = {
      pending: styles.statusPending,
      assigned: styles.statusAssigned,
      accepted: styles.statusAccepted,
      picked_up: styles.statusPickedUp,
      in_transit: styles.statusInTransit,
      delivered: styles.statusDelivered,
      cancelled: styles.statusCancelled,
    };
    return statusStyles[status as keyof typeof statusStyles] || styles.statusPending;
  };

  const getStatusTextStyle = (status: string) => {
    const textStyles = {
      pending: styles.textPending,
      assigned: styles.textAssigned,
      accepted: styles.textAccepted,
      picked_up: styles.textPickedUp,
      in_transit: styles.textInTransit,
      delivered: styles.textDelivered,
      cancelled: styles.textCancelled,
    };
    return textStyles[status as keyof typeof textStyles] || styles.textPending;
  };

  return (
    <ScrollView 
      style={globalStyles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Driver Dashboard</Text>
        <Text style={styles.headerSubtitle}>
          Welcome back, {driverProfile?.name || 'Driver'}
        </Text>
      </View>

      <View style={styles.content}>
        {renderStatusCard()}
        {renderStatsCard()}
        {renderOrdersCard()}
        {renderQuickActions()}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text.inverse,
    marginBottom: SPACING.xs,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.inverse + 'CC',
  },
  content: {
    padding: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  viewAllText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },

  // Status card styles
  statusCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  statusTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  statusToggle: {
    padding: SPACING.xs,
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: SPACING.sm,
  },
  indicatorOnline: {
    backgroundColor: COLORS.success,
  },
  indicatorOffline: {
    backgroundColor: COLORS.text.disabled,
  },
  statusText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  textOnline: {
    color: COLORS.success,
  },
  textOffline: {
    color: COLORS.text.disabled,
  },
  statusOnline: {
    backgroundColor: COLORS.success + '20',
  },
  statusOffline: {
    backgroundColor: COLORS.text.disabled + '20',
  },
  locationText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },

  // Stats card styles
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },

  // Orders card styles
  ordersScroll: {
    marginHorizontal: -SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: SPACING.md,
    marginRight: SPACING.sm,
    width: width * 0.7,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  orderId: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  orderStatus: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPending: { backgroundColor: COLORS.warning + '20' },
  statusAssigned: { backgroundColor: COLORS.primary + '20' },
  statusAccepted: { backgroundColor: COLORS.secondary + '20' },
  statusPickedUp: { backgroundColor: COLORS.info + '20' },
  statusInTransit: { backgroundColor: COLORS.primary + '20' },
  statusDelivered: { backgroundColor: COLORS.success + '20' },
  statusCancelled: { backgroundColor: COLORS.error + '20' },
  orderStatusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  textPending: { color: COLORS.warning },
  textAssigned: { color: COLORS.primary },
  textAccepted: { color: COLORS.secondary },
  textPickedUp: { color: COLORS.info },
  textInTransit: { color: COLORS.primary },
  textDelivered: { color: COLORS.success },
  textCancelled: { color: COLORS.error },
  orderAddress: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  orderEarnings: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.success,
  },

  // Quick actions styles
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    alignItems: 'center',
    padding: SPACING.sm,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  actionText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },

  // Empty state styles
  emptyOrders: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.disabled,
    marginTop: SPACING.sm,
  },
});

export default DashboardScreen;