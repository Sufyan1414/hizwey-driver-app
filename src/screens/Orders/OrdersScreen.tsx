import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { useGetAssignedOrdersQuery, useAcceptOrderMutation, useRejectOrderMutation } from '../../store/slices/apiSlice';
import { addAssignedOrder, removeAssignedOrder, setLoading } from '../../store/slices/orderSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { COLORS, FONT_SIZES, SPACING, SUCCESS_MESSAGES } from '../../constants';
import { Order, OrderStatus } from '../../types';
import { socketService } from '../../services/socketService';

const OrdersScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'assigned' | 'active'>('assigned');

  // Redux selectors
  const assignedOrders = useSelector((state: RootState) => state.orders.assignedOrders);
  const activeOrders = useSelector((state: RootState) => state.orders.activeOrders);
  const isLoading = useSelector((state: RootState) => state.orders.isLoading);

  // API hooks
  const { data: ordersData, refetch: refetchOrders } = useGetAssignedOrdersQuery(undefined, {
    pollingInterval: 30000, // Poll every 30 seconds
  });
  const [acceptOrder] = useAcceptOrderMutation();
  const [rejectOrder] = useRejectOrderMutation();

  useEffect(() => {
    if (ordersData) {
      // Handle real-time order assignments
    }
  }, [ordersData]);

  useEffect(() => {
    // Setup socket listeners for real-time updates
    socketService.on('order_assigned', (data) => {
      dispatch(addAssignedOrder(data.order));
      showOrderAssignedNotification(data.order);
    });

    socketService.on('order_updated', (data) => {
      // Handle order updates
    });

    socketService.on('order_cancelled', (data) => {
      dispatch(removeAssignedOrder(data.orderId));
    });

    return () => {
      socketService.off('order_assigned');
      socketService.off('order_updated');
      socketService.off('order_cancelled');
    };
  }, []);

  const showOrderAssignedNotification = (order: Order) => {
    Alert.alert(
      'New Order Assigned',
      `Order #${order.id} has been assigned to you.\n\nPickup: ${order.pickupAddress.street}\nDelivery: ${order.deliveryAddress.street}`,
      [
        {
          text: 'Reject',
          style: 'destructive',
          onPress: () => handleRejectOrder(order.id, 'Driver rejected order'),
        },
        {
          text: 'Accept',
          onPress: () => handleAcceptOrder(order.id),
        },
      ]
    );
  };

  const handleAcceptOrder = async (orderId: string) => {
    try {
      dispatch(setLoading(true));
      await acceptOrder(orderId).unwrap();
      
      // Remove from assigned orders and add to active orders
      dispatch(removeAssignedOrder(orderId));
      
      Alert.alert('Success', SUCCESS_MESSAGES.ORDER_ACCEPTED);
    } catch (error) {
      Alert.alert('Error', 'Failed to accept order. Please try again.');
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleRejectOrder = async (orderId: string, reason?: string) => {
    try {
      await rejectOrder({ orderId, reason }).unwrap();
      dispatch(removeAssignedOrder(orderId));
    } catch (error) {
      Alert.alert('Error', 'Failed to reject order. Please try again.');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetchOrders();
    } finally {
      setRefreshing(false);
    }
  };

  const renderOrderCard = ({ item: order }: { item: Order }) => (
    <TouchableOpacity
      style={styles.orderCard}
      onPress={() => navigation.navigate('OrderDetails' as never, { orderId: order.id } as never)}
      activeOpacity={0.8}
    >
      <View style={styles.orderHeader}>
        <View style={styles.orderInfo}>
          <Text style={styles.orderId}>#{order.id}</Text>
          <Text style={styles.orderTime}>
            {new Date(order.createdAt).toLocaleTimeString()}
          </Text>
        </View>
        <View style={[styles.statusBadge, getStatusStyle(order.status)]}>
          <Text style={[styles.statusText, getStatusTextStyle(order.status)]}>
            {order.status.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.addressSection}>
        <View style={styles.addressItem}>
          <Icon name="location-on" size={16} color={COLORS.success} />
          <Text style={styles.addressLabel}>Pickup</Text>
        </View>
        <Text style={styles.addressText}>
          {order.pickupAddress.street}, {order.pickupAddress.city}
        </Text>
      </View>

      <View style={styles.addressSection}>
        <View style={styles.addressItem}>
          <Icon name="location-on" size={16} color={COLORS.primary} />
          <Text style={styles.addressLabel}>Delivery</Text>
        </View>
        <Text style={styles.addressText}>
          {order.deliveryAddress.street}, {order.deliveryAddress.city}
        </Text>
      </View>

      <View style={styles.orderDetails}>
        <View style={styles.detailItem}>
          <Icon name="schedule" size={16} color={COLORS.text.secondary} />
          <Text style={styles.detailText}>
            {Math.round(order.duration / 60)} min • {order.distance.toFixed(1)} km
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Icon name="attach-money" size={16} color={COLORS.success} />
          <Text style={styles.detailText}>
            ${order.deliveryFee.toFixed(2)} + tip
          </Text>
        </View>
      </View>

      {selectedTab === 'assigned' && order.status === 'assigned' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.rejectButton]}
            onPress={() => handleRejectOrder(order.id)}
          >
            <Text style={styles.rejectButtonText}>Reject</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.acceptButton]}
            onPress={() => handleAcceptOrder(order.id)}
          >
            <Text style={styles.acceptButtonText}>Accept</Text>
          </TouchableOpacity>
        </View>
      )}

      {selectedTab === 'active' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton]}
            onPress={() => handleOrderAction(order)}
          >
            <Text style={styles.primaryButtonText}>
              {getActionButtonText(order.status)}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  const handleOrderAction = (order: Order) => {
    switch (order.status) {
      case 'accepted':
        navigation.navigate('OrderDetails' as never, { orderId: order.id } as never);
        break;
      case 'picked_up':
        navigation.navigate('Navigation' as never, { orderId: order.id } as never);
        break;
      case 'in_transit':
        navigation.navigate('DeliveryConfirmation' as never, { orderId: order.id } as never);
        break;
      default:
        navigation.navigate('OrderDetails' as never, { orderId: order.id } as never);
    }
  };

  const getStatusStyle = (status: string) => {
    const stylesMap = {
      pending: styles.statusPending,
      assigned: styles.statusAssigned,
      accepted: styles.statusAccepted,
      picked_up: styles.statusPickedUp,
      in_transit: styles.statusInTransit,
      delivered: styles.statusDelivered,
      cancelled: styles.statusCancelled,
    };
    return stylesMap[status as keyof typeof stylesMap] || styles.statusPending;
  };

  const getStatusTextStyle = (status: string) => {
    const textStylesMap = {
      pending: styles.textPending,
      assigned: styles.textAssigned,
      accepted: styles.textAccepted,
      picked_up: styles.textPickedUp,
      in_transit: styles.textInTransit,
      delivered: styles.textDelivered,
      cancelled: styles.textCancelled,
    };
    return textStylesMap[status as keyof typeof textStylesMap] || styles.textPending;
  };

  const getActionButtonText = (status: string) => {
    const actionTexts = {
      accepted: 'Navigate to Pickup',
      picked_up: 'Navigate to Delivery',
      in_transit: 'Confirm Delivery',
      delivered: 'View Details',
    };
    return actionTexts[status as keyof typeof actionTexts] || 'View Details';
  };

  const renderTabBar = () => (
    <View style={styles.tabBar}>
      <TouchableOpacity
        style={[styles.tab, selectedTab === 'assigned' && styles.activeTab]}
        onPress={() => setSelectedTab('assigned')}
      >
        <Text style={[styles.tabText, selectedTab === 'assigned' && styles.activeTabText]}>
          Assigned ({assignedOrders.length})
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tab, selectedTab === 'active' && styles.activeTab]}
        onPress={() => setSelectedTab('active')}
      >
        <Text style={[styles.tabText, selectedTab === 'active' && styles.activeTabText]}>
          Active ({activeOrders.length})
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon 
        name={selectedTab === 'assigned' ? 'assignment' : 'local-shipping'} 
        size={64} 
        color={COLORS.text.disabled} 
      />
      <Text style={styles.emptyTitle}>
        {selectedTab === 'assigned' ? 'No Assigned Orders' : 'No Active Orders'}
      </Text>
      <Text style={styles.emptyDescription}>
        {selectedTab === 'assigned' 
          ? 'New orders will appear here when assigned to you'
          : 'Accepted orders will appear here for tracking'
        }
      </Text>
    </View>
  );

  const ordersToShow = selectedTab === 'assigned' ? assignedOrders : activeOrders;

  return (
    <View style={globalStyles.container}>
      {renderTabBar()}
      
      <FlatList
        data={ordersToShow}
        renderItem={renderOrderCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  listContainer: {
    padding: SPACING.md,
  },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  orderTime: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center',
  },
  statusPending: { backgroundColor: COLORS.warning + '20' },
  statusAssigned: { backgroundColor: COLORS.primary + '20' },
  statusAccepted: { backgroundColor: COLORS.secondary + '20' },
  statusPickedUp: { backgroundColor: COLORS.info + '20' },
  statusInTransit: { backgroundColor: COLORS.primary + '20' },
  statusDelivered: { backgroundColor: COLORS.success + '20' },
  statusCancelled: { backgroundColor: COLORS.error + '20' },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    textAlign: 'center',
  },
  textPending: { color: COLORS.warning },
  textAssigned: { color: COLORS.primary },
  textAccepted: { color: COLORS.secondary },
  textPickedUp: { color: COLORS.info },
  textInTransit: { color: COLORS.primary },
  textDelivered: { color: COLORS.success },
  textCancelled: { color: COLORS.error },
  addressSection: {
    marginBottom: SPACING.md,
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  addressLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text.secondary,
    marginLeft: SPACING.xs,
  },
  addressText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    marginLeft: 24,
    lineHeight: 20,
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginLeft: SPACING.xs,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectButton: {
    backgroundColor: COLORS.error + '20',
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  acceptButton: {
    backgroundColor: COLORS.success,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
  },
  rejectButtonText: {
    color: COLORS.error,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  acceptButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.secondary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  emptyDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default OrdersScreen;