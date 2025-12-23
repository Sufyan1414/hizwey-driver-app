import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  Linking,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import {
  useGetOrderDetailsQuery,
  useUpdateOrderStatusMutation,
  useOptimizeRouteMutation,
  useGetOptimizedRouteQuery,
} from '../../store/slices/apiSlice';
import { updateActiveOrder } from '../../store/slices/orderSlice';
import { setCurrentLocation } from '../../store/slices/locationSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { 
  COLORS, 
  FONT_SIZES, 
  SPACING, 
  GOOGLE_MAPS_API_KEY 
} from '../../constants';
import { Order } from '../../types';
import { locationService } from '../../services/locationService';
import { getGoogleMapsDirections } from '../../utils/mapUtils';

const { width, height } = Dimensions.get('window');

type RouteParams = {
  Navigation: {
    orderId?: string;
    multiOrder?: boolean;
  };
};

const NavigationScreen: React.FC = () => {
  const route = useRoute<RouteProp<RouteParams, 'Navigation'>>();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [mapRef, setMapRef] = useState<MapView>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [routePolyline, setRoutePolyline] = useState<any[]>([]);
  const [region, setRegion] = useState<Region>({
    latitude: 37.78825,
    longitude: -122.4324,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });

  const { orderId, multiOrder } = route.params;
  const currentLocation = useSelector((state: RootState) => state.location.currentLocation);
  const activeOrders = useSelector((state: RootState) => state.orders.activeOrders);
  const routeOrders = useSelector((state: RootState) => state.orders.route);

  // API hooks
  const { data: orderData } = useGetOrderDetailsQuery(orderId!, {
    skip: !orderId,
  });
  const [updateOrderStatus] = useUpdateOrderStatusMutation();
  const { data: optimizedRoute } = useGetOptimizedRouteQuery(routeOrders.map(o => o.id), {
    skip: !multiOrder || routeOrders.length === 0,
  });

  const order = orderData;
  const ordersToShow = multiOrder ? routeOrders : order ? [order] : [];

  useEffect(() => {
    if (currentLocation) {
      setRegion(prev => ({
        ...prev,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
      }));
    }
  }, [currentLocation]);

  useEffect(() => {
    // Start location tracking for navigation
    if (orderId) {
      locationService.startLocationTracking(5000); // High accuracy for navigation
    }

    return () => {
      // Stop high accuracy tracking when leaving screen
      if (orderId) {
        locationService.enableLowAccuracyMode();
      }
    };
  }, [orderId]);

  const handleStatusUpdate = async (newStatus: string) => {
    if (!order) return;

    try {
      await updateOrderStatus({ orderId: order.id, status: newStatus }).unwrap();
      dispatch(updateActiveOrder({ orderId: order.id, updates: { status: newStatus } }));
      
      if (newStatus === 'picked_up') {
        // Move to next waypoint if multiple orders
        if (multiOrder && currentStep < routeOrders.length - 1) {
          setCurrentStep(prev => prev + 1);
        } else {
          Alert.alert('Success', 'Order picked up! Navigate to delivery location.');
        }
      } else if (newStatus === 'delivered') {
        Alert.alert('Success', 'Delivery completed!');
        navigation.navigate('Orders' as never, undefined as never);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update order status.');
    }
  };

  const handleOpenInGoogleMaps = () => {
    if (!ordersToShow[currentStep]) return;

    const targetOrder = ordersToShow[currentStep];
    const targetAddress = targetOrder.status === 'picked_up' || targetOrder.status === 'in_transit' 
      ? targetOrder.deliveryAddress 
      : targetOrder.pickupAddress;

    const url = getGoogleMapsDirections(
      currentLocation?.latitude,
      currentLocation?.longitude,
      targetAddress.latitude,
      targetAddress.longitude
    );
    Linking.openURL(url);
  };

  const handleCallCustomer = () => {
    if (order?.customerPhone) {
      Linking.openURL(`tel:${order.customerPhone}`);
    }
  };

  const renderMap = () => {
    if (!ordersToShow.length || !currentLocation) return null;

    const currentOrder = ordersToShow[currentStep];
    if (!currentOrder) return null;

    const targetAddress = currentOrder.status === 'picked_up' || currentOrder.status === 'in_transit'
      ? currentOrder.deliveryAddress
      : currentOrder.pickupAddress;

    const markers = ordersToShow.map((ord, index) => {
      const isCurrent = index === currentStep;
      const isPickup = ord.status === 'assigned' || ord.status === 'accepted';
      
      return {
        id: ord.id,
        coordinate: {
          latitude: isPickup ? ord.pickupAddress.latitude : ord.deliveryAddress.latitude,
          longitude: isPickup ? ord.pickupAddress.longitude : ord.deliveryAddress.longitude,
        },
        title: `${isPickup ? 'Pickup' : 'Delivery'} - Order #${ord.id}`,
        description: isPickup ? ord.pickupAddress.street : ord.deliveryAddress.street,
        isCurrent,
        isPickup,
      };
    });

    return (
      <View style={styles.mapContainer}>
        <MapView
          ref={(ref) => setMapRef(ref)}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          region={region}
          showsUserLocation={true}
          showsMyLocationButton={true}
          showsCompass={true}
          toolbarEnabled={false}
          onRegionChangeComplete={setRegion}
        >
          {/* Markers for all orders */}
          {markers.map((marker) => (
            <Marker
              key={marker.id}
              coordinate={marker.coordinate}
              title={marker.title}
              description={marker.description}
              pinColor={marker.isCurrent ? COLORS.primary : (marker.isPickup ? COLORS.success : COLORS.info)}
            >
              <View style={[
                styles.marker,
                marker.isCurrent && styles.currentMarker,
                marker.isPickup && styles.pickupMarker,
                !marker.isPickup && styles.deliveryMarker
              ]}>
                <Icon 
                  name={marker.isPickup ? 'local-shipping' : 'location-on'} 
                  size={16} 
                  color={COLORS.text.inverse} 
                />
              </View>
            </Marker>
          ))}

          {/* Route polyline */}
          {routePolyline.length > 0 && (
            <Polyline
              coordinates={routePolyline}
              strokeColor={COLORS.primary}
              strokeWidth={4}
              lineDashPattern={[5, 5]}
            />
          )}
        </MapView>
      </View>
    );
  };

  const renderNavigationInfo = () => {
    if (!ordersToShow.length || !currentOrder) return null;

    const currentOrder = ordersToShow[currentStep];
    const targetAddress = currentOrder.status === 'picked_up' || currentOrder.status === 'in_transit'
      ? currentOrder.deliveryAddress
      : currentOrder.pickupAddress;

    return (
      <View style={styles.navigationInfo}>
        <View style={styles.infoHeader}>
          <Text style={styles.stepText}>
            Stop {currentStep + 1} of {ordersToShow.length}
          </Text>
          <Text style={styles.orderIdText}>#{currentOrder.id}</Text>
        </View>
        
        <View style={styles.addressContainer}>
          <View style={styles.addressRow}>
            <Icon 
              name={currentOrder.status === 'picked_up' || currentOrder.status === 'in_transit' ? 'location-on' : 'local-shipping'} 
              size={20} 
              color={currentOrder.status === 'picked_up' || currentOrder.status === 'in_transit' ? COLORS.primary : COLORS.success} 
            />
            <View style={styles.addressText}>
              <Text style={styles.addressLabel}>
                {currentOrder.status === 'picked_up' || currentOrder.status === 'in_transit' ? 'Delivery' : 'Pickup'}
              </Text>
              <Text style={styles.addressValue}>
                {targetAddress.street}, {targetAddress.city}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.callButton]}
            onPress={handleCallCustomer}
          >
            <Icon name="phone" size={20} color={COLORS.text.inverse} />
            <Text style={styles.callButtonText}>Call</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.googleMapsButton]}
            onPress={handleOpenInGoogleMaps}
          >
            <Icon name="map" size={20} color={COLORS.text.inverse} />
            <Text style={styles.googleMapsButtonText}>Google Maps</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderStatusActions = () => {
    if (!currentOrder) return null;

    const status = currentOrder.status;

    switch (status) {
      case 'accepted':
        return (
          <TouchableOpacity
            style={[styles.statusButton, styles.pickupButton]}
            onPress={() => handleStatusUpdate('picked_up')}
          >
            <Text style={styles.statusButtonText}>I've Picked Up the Order</Text>
          </TouchableOpacity>
        );

      case 'picked_up':
      case 'in_transit':
        return (
          <TouchableOpacity
            style={[styles.statusButton, styles.deliveryButton]}
            onPress={() => navigation.navigate('DeliveryConfirmation' as never, { orderId: currentOrder.id } as never)}
          >
            <Text style={styles.statusButtonText}>Confirm Delivery</Text>
          </TouchableOpacity>
        );

      default:
        return null;
    }
  };

  if (!order && !multiOrder) {
    return (
      <View style={globalStyles.centerContent}>
        <Text>Loading navigation...</Text>
      </View>
    );
  }

  return (
    <View style={globalStyles.container}>
      {renderMap()}
      
      <View style={styles.bottomPanel}>
        {renderNavigationInfo()}
        {renderStatusActions()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  marker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
  },
  pickupMarker: {
    backgroundColor: COLORS.success,
  },
  deliveryMarker: {
    backgroundColor: COLORS.info,
  },
  bottomPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  navigationInfo: {
    marginBottom: SPACING.md,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  stepText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text.primary,
  },
  orderIdText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    fontFamily: 'monospace',
  },
  addressContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressText: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  addressLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
    marginBottom: 4,
  },
  addressValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  callButton: {
    backgroundColor: COLORS.success,
  },
  googleMapsButton: {
    backgroundColor: COLORS.primary,
  },
  callButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginLeft: SPACING.xs,
  },
  googleMapsButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginLeft: SPACING.xs,
  },
  statusButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  pickupButton: {
    backgroundColor: COLORS.success,
  },
  deliveryButton: {
    backgroundColor: COLORS.primary,
  },
  statusButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
  },
});

export default NavigationScreen;