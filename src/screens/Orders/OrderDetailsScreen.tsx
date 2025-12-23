import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  Dimensions,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import {
  useGetOrderDetailsQuery,
  useUpdateOrderStatusMutation,
  useOptimizeRouteMutation,
} from '../../store/slices/apiSlice';
import { updateActiveOrder, addActiveOrder } from '../../store/slices/orderSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { 
  COLORS, 
  FONT_SIZES, 
  SPACING, 
  GOOGLE_MAPS_API_KEY,
  SUCCESS_MESSAGES 
} from '../../constants';
import { Order, OrderStatus } from '../../types';
import { locationService } from '../../services/locationService';
import { getGoogleMapsDirections } from '../../utils/mapUtils';

const { width, height } = Dimensions.get('window');

type RouteParams = {
  OrderDetails: {
    orderId: string;
  };
};

const OrderDetailsScreen: React.FC = () => {
  const route = useRoute<RouteProp<RouteParams, 'OrderDetails'>>();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);

  const { orderId } = route.params;
  const currentLocation = useSelector((state: RootState) => state.location.currentLocation);

  // API hooks
  const { data: orderData, refetch: refetchOrder } = useGetOrderDetailsQuery(orderId, {
    pollingInterval: 10000, // Poll every 10 seconds
  });
  const [updateOrderStatus] = useUpdateOrderStatusMutation();
  const [optimizeRoute] = useOptimizeRouteMutation();

  const order = orderData;

  useEffect(() => {
    if (order) {
      dispatch(updateActiveOrder({ orderId: order.id, updates: order }));
    }
  }, [order, dispatch]);

  const handleStatusUpdate = async (newStatus: OrderStatus, data?: any) => {
    try {
      await updateOrderStatus({ orderId, status: newStatus, data }).unwrap();
      
      // Update local state
      dispatch(updateActiveOrder({ orderId, updates: { status: newStatus, ...data } }));
      
      // Handle specific status transitions
      switch (newStatus) {
        case 'accepted':
          dispatch(addActiveOrder(order!));
          Alert.alert('Success', 'Order accepted! Navigate to pickup location.');
          navigation.navigate('Navigation' as never, { orderId } as never);
          break;
        case 'picked_up':
          Alert.alert('Success', 'Order picked up! Navigate to delivery location.');
          navigation.navigate('Navigation' as never, { orderId } as never);
          break;
        case 'delivered':
          Alert.alert('Success', 'Delivery confirmed!');
          navigation.navigate('Orders' as never, undefined as never);
          break;
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update order status. Please try again.');
    }
  };

  const handleCallCustomer = () => {
    if (order?.customerPhone) {
      Linking.openURL(`tel:${order.customerPhone}`);
    }
  };

  const handleOpenInMaps = (address: any, type: 'pickup' | 'delivery') => {
    const url = getGoogleMapsDirections(
      currentLocation?.latitude,
      currentLocation?.longitude,
      address.latitude,
      address.longitude
    );
    Linking.openURL(url);
  };

  const handleNavigate = (type: 'pickup' | 'delivery') => {
    const targetAddress = type === 'pickup' ? order?.pickupAddress : order?.deliveryAddress;
    if (targetAddress) {
      handleOpenInMaps(targetAddress, type);
    }
  };

  const renderMap = () => {
    if (!order) return null;

    const initialRegion = {
      latitude: order.pickupAddress.latitude,
      longitude: order.pickupAddress.longitude,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    };

    const pickupCoords = {
      latitude: order.pickupAddress.latitude,
      longitude: order.pickupAddress.longitude,
    };

    const deliveryCoords = {
      latitude: order.deliveryAddress.latitude,
      longitude: order.deliveryAddress.longitude,
    };

    const driverCoords = currentLocation ? {
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
    } : null;

    return (
      <View style={styles.mapContainer}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={initialRegion}
          showsUserLocation={true}
          showsMyLocationButton={true}
          showsCompass={true}
          toolbarEnabled={false}
        >
          {/* Pickup marker */}
          <Marker
            coordinate={pickupCoords}
            title="Pickup Location"
            description={order.pickupAddress.street}
            pinColor={COLORS.success}
          >
            <View style={styles.pickupMarker}>
              <Icon name="local-shipping" size={20} color={COLORS.text.inverse} />
            </View>
          </Marker>

          {/* Delivery marker */}
          <Marker
            coordinate={deliveryCoords}
            title="Delivery Location"
            description={order.deliveryAddress.street}
            pinColor={COLORS.primary}
          >
            <View style={styles.deliveryMarker}>
              <Icon name="location-on" size={20} color={COLORS.text.inverse} />
            </View>
          </Marker>

          {/* Driver location marker */}
          {driverCoords && (
            <Marker
              coordinate={driverCoords}
              title="Your Location"
              pinColor={COLORS.info}
            >
              <View style={styles.driverMarker}>
                <Icon name="person" size={16} color={COLORS.text.inverse} />
              </View>
            </Marker>
          )}

          {/* Route line */}
          <Polyline
            coordinates={[pickupCoords, deliveryCoords]}
            strokeColor={COLORS.primary}
            strokeWidth={3}
            lineDashPattern={[5, 5]}
          />
        </MapView>
      </View>
    );
  };

  const renderOrderInfo = () => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Order Information</Text>
        <Text style={styles.orderId}>#{order?.id}</Text>
      </View>
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Customer:</Text>
        <Text style={styles.infoValue}>{order?.customerName}</Text>
      </View>
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Items:</Text>
        <Text style={styles.infoValue}>{order?.items.length} items</Text>
      </View>
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Total Amount:</Text>
        <Text style={styles.infoValue}>${order?.totalAmount.toFixed(2)}</Text>
      </View>
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Delivery Fee:</Text>
        <Text style={styles.infoValue}>${order?.deliveryFee.toFixed(2)}</Text>
      </View>
      
      {order?.tip && (
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Tip:</Text>
          <Text style={styles.infoValue}>${order.tip.toFixed(2)}</Text>
        </View>
      )}
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Distance:</Text>
        <Text style={styles.infoValue}>{order?.distance.toFixed(1)} km</Text>
      </View>
      
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Est. Duration:</Text>
        <Text style={styles.infoValue}>{Math.round((order?.duration || 0) / 60)} min</Text>
      </View>
    </View>
  );

  const renderItems = () => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Items</Text>
      {order?.items.map((item) => (
        <View key={item.id} style={styles.itemRow}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemDescription}>{item.description}</Text>
          </View>
          <View style={styles.itemQty}>
            <Text style={styles.itemQuantity}>x{item.quantity}</Text>
          </View>
          <View style={styles.itemPrice}>
            <Text style={styles.itemPriceText}>${item.price.toFixed(2)}</Text>
          </View>
        </View>
      ))}
    </View>
  );

  const renderAddress = (type: 'pickup' | 'delivery', address: any) => (
    <View style={styles.card}>
      <View style={styles.addressHeader}>
        <View style={styles.addressTitle}>
          <Icon 
            name={type === 'pickup' ? 'local-shipping' : 'location-on'} 
            size={20} 
            color={type === 'pickup' ? COLORS.success : COLORS.primary} 
          />
          <Text style={styles.addressTitleText}>
            {type === 'pickup' ? 'Pickup Location' : 'Delivery Location'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.navigateButton}
          onPress={() => handleNavigate(type)}
        >
          <Icon name="navigation" size={16} color={COLORS.primary} />
          <Text style={styles.navigateButtonText}>Navigate</Text>
        </TouchableOpacity>
      </View>
      
      <Text style={styles.addressText}>{address.street}</Text>
      <Text style={styles.addressText}>{address.city}, {address.state} {address.zipCode}</Text>
      
      {address.buildingInfo && (
        <Text style={styles.buildingInfo}>Building: {address.buildingInfo}</Text>
      )}
      
      {address.landmark && (
        <Text style={styles.landmark}>Landmark: {address.landmark}</Text>
      )}
      
      {type === 'delivery' && order?.otp && (
        <View style={styles.otpContainer}>
          <Text style={styles.otpLabel}>Delivery OTP:</Text>
          <Text style={styles.otpValue}>{order.otp}</Text>
        </View>
      )}
    </View>
  );

  const renderActionButtons = () => {
    if (!order) return null;

    const status = order.status;

    switch (status) {
      case 'assigned':
        return (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.rejectButton]}
              onPress={() => handleStatusUpdate('cancelled' as OrderStatus)}
            >
              <Text style={styles.rejectButtonText}>Reject Order</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.acceptButton]}
              onPress={() => handleStatusUpdate('accepted' as OrderStatus)}
            >
              <Text style={styles.acceptButtonText}>Accept Order</Text>
            </TouchableOpacity>
          </View>
        );

      case 'accepted':
        return (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={handleCallCustomer}
            >
              <Icon name="phone" size={16} color={COLORS.primary} />
              <Text style={styles.secondaryButtonText}>Call Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={() => handleStatusUpdate('picked_up' as OrderStatus)}
            >
              <Text style={styles.primaryButtonText}>Picked Up</Text>
            </TouchableOpacity>
          </View>
        );

      case 'picked_up':
        return (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={handleCallCustomer}
            >
              <Icon name="phone" size={16} color={COLORS.primary} />
              <Text style={styles.secondaryButtonText}>Call Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={() => navigation.navigate('DeliveryConfirmation' as never, { orderId } as never)}
            >
              <Text style={styles.primaryButtonText}>Confirm Delivery</Text>
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  if (!order) {
    return (
      <View style={globalStyles.centerContent}>
        <Text>Loading order details...</Text>
      </View>
    );
  }

  return (
    <View style={globalStyles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {renderMap()}
        {renderOrderInfo()}
        {renderItems()}
        {renderAddress('pickup', order.pickupAddress)}
        {renderAddress('delivery', order.deliveryAddress)}
        
        {order.specialInstructions && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Special Instructions</Text>
            <Text style={styles.instructionsText}>{order.specialInstructions}</Text>
          </View>
        )}
      </ScrollView>
      
      {renderActionButtons()}
    </View>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    height: height * 0.3,
    marginBottom: SPACING.md,
  },
  map: {
    flex: 1,
  },
  pickupMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deliveryMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.info,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    margin: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  orderId: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    fontFamily: 'monospace',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border + '40',
  },
  infoLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
    flex: 1,
  },
  infoValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    fontWeight: '500',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border + '40',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.text.primary,
  },
  itemDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  itemQty: {
    marginHorizontal: SPACING.sm,
  },
  itemQuantity: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.secondary,
  },
  itemPrice: {
    minWidth: 60,
    alignItems: 'flex-end',
  },
  itemPriceText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.text.primary,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  addressTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressTitleText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginLeft: SPACING.xs,
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.primary + '20',
    borderRadius: 8,
  },
  navigateButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
    fontWeight: '500',
  },
  addressText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  buildingInfo: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
    fontStyle: 'italic',
  },
  landmark: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },
  otpContainer: {
    backgroundColor: COLORS.warning + '20',
    padding: SPACING.sm,
    borderRadius: 8,
    marginTop: SPACING.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  otpLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  otpValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.warning,
    fontFamily: 'monospace',
  },
  instructionsText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    lineHeight: 22,
  },
  actionButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: SPACING.md,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  rejectButton: {
    backgroundColor: COLORS.error + '20',
    borderWidth: 1,
    borderColor: COLORS.error,
    marginRight: SPACING.sm,
  },
  acceptButton: {
    backgroundColor: COLORS.success,
    marginLeft: SPACING.sm,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
  },
  secondaryButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginRight: SPACING.sm,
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
    marginLeft: SPACING.xs,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginLeft: SPACING.xs,
  },
});

export default OrderDetailsScreen;