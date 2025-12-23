import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import {
  useOptimizeRouteMutation,
  useGetOptimizedRouteQuery,
} from '../../store/slices/apiSlice';
import { setRoute } from '../../store/slices/orderSlice';
import { RootState } from '../../store';
import { globalStyles } from '../../styles/globalStyles';
import { 
  COLORS, 
  FONT_SIZES, 
  SPACING, 
  ORDER_CONFIG 
} from '../../constants';
import { Order } from '../../types';
import { locationService } from '../../services/locationService';
import { calculateDistance, getOptimizedRoute } from '../../utils/mapUtils';

const { width, height } = Dimensions.get('window');

const RouteOptimizationScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedOrders, setOptimizedOrders] = useState<Order[]>([]);
  const [totalDistance, setTotalDistance] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [routePolyline, setRoutePolyline] = useState<any[]>([]);

  // Redux selectors
  const activeOrders = useSelector((state: RootState) => state.orders.activeOrders);
  const currentLocation = useSelector((state: RootState) => state.location.currentLocation);
  const driverProfile = useSelector((state: RootState) => state.driver.profile);

  // API hooks
  const [optimizeRoute] = useOptimizeRouteMutation();

  // Filter eligible orders for route optimization
  const eligibleOrders = activeOrders.filter(order => 
    ['accepted', 'picked_up'].includes(order.status)
  );

  useEffect(() => {
    if (eligibleOrders.length < 2) {
      Alert.alert(
        'Route Optimization',
        'You need at least 2 orders to optimize a route.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    }
  }, [eligibleOrders.length]);

  const handleOptimizeRoute = async () => {
    if (eligibleOrders.length < 2) return;
    if (eligibleOrders.length > ORDER_CONFIG.routeOptimizationMaxOrders) {
      Alert.alert(
        'Too Many Orders',
        `Maximum ${ORDER_CONFIG.routeOptimizationMaxOrders} orders can be optimized at once.`
      );
      return;
    }

    setIsOptimizing(true);

    try {
      const orderIds = eligibleOrders.map(order => order.id);
      const result = await optimizeRoute(orderIds).unwrap();
      
      if (result) {
        // Calculate metrics for the optimized route
        await calculateRouteMetrics(eligibleOrders);
        dispatch(setRoute(eligibleOrders));
        
        Alert.alert(
          'Route Optimized',
          'Your route has been optimized! Click "Start Navigation" to begin.',
          [
            { text: 'OK', onPress: () => {} },
            { text: 'Start Navigation', onPress: () => navigation.navigate('Navigation' as never, { multiOrder: true } as never) }
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to optimize route. Please try again.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const calculateRouteMetrics = async (orders: Order[]) => {
    if (!currentLocation || orders.length === 0) return;

    try {
      let totalDist = 0;
      let totalTime = 0;
      let currentPoint = {
        lat: currentLocation.latitude,
        lng: currentLocation.longitude,
      };

      for (let i = 0; i < orders.length; i++) {
        const order = orders[i];
        const targetAddress = order.status === 'accepted' 
          ? order.pickupAddress 
          : order.deliveryAddress;

        const distance = calculateDistance(
          currentPoint.lat,
          currentPoint.lng,
          targetAddress.latitude,
          targetAddress.longitude
        );

        totalDist += distance;
        totalTime += distance * 2; // Rough estimate: 2 minutes per km

        currentPoint = {
          lat: targetAddress.latitude,
          lng: targetAddress.longitude,
        };
      }

      setTotalDistance(totalDist);
      setTotalDuration(totalTime);
    } catch (error) {
      console.error('Error calculating route metrics:', error);
    }
  };

  const renderOrderCard = (order: Order, index: number) => {
    const isPickup = order.status === 'accepted';
    const targetAddress = isPickup ? order.pickupAddress : order.deliveryAddress;

    return (
      <View key={order.id} style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <View style={styles.orderNumber}>
            <Text style={styles.orderNumberText}>{index + 1}</Text>
          </View>
          <View style={styles.orderInfo}>
            <Text style={styles.orderId}>#{order.id}</Text>
            <Text style={styles.orderStatus}>
              {isPickup ? 'Pickup' : 'Delivery'}
            </Text>
          </View>
          <View style={styles.orderDistance}>
            <Text style={styles.distanceText}>
              {calculateDistance(
                currentLocation?.latitude || 0,
                currentLocation?.longitude || 0,
                targetAddress.latitude,
                targetAddress.longitude
              ).toFixed(1)}km
            </Text>
          </View>
        </View>

        <View style={styles.addressContainer}>
          <Icon 
            name={isPickup ? 'local-shipping' : 'location-on'} 
            size={16} 
            color={isPickup ? COLORS.success : COLORS.primary} 
          />
          <Text style={styles.addressText}>
            {targetAddress.street}, {targetAddress.city}
          </Text>
        </View>

        <View style={styles.orderMeta}>
          <Text style={styles.orderAmount}>
            ${order.deliveryFee.toFixed(2)}
          </Text>
          <Text style={styles.orderItems}>
            {order.items.length} items
          </Text>
        </View>
      </View>
    );
  };

  const renderMap = () => {
    if (!currentLocation || eligibleOrders.length === 0) return null;

    const initialRegion = {
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    };

    const markers = [
      // Driver location
      {
        id: 'driver',
        coordinate: {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        },
        title: 'Your Location',
        description: 'Current position',
        isDriver: true,
      },
      // Order locations
      ...eligibleOrders.map((order, index) => {
        const isPickup = order.status === 'accepted';
        const address = isPickup ? order.pickupAddress : order.deliveryAddress;
        
        return {
          id: order.id,
          coordinate: {
            latitude: address.latitude,
            longitude: address.longitude,
          },
          title: `${isPickup ? 'Pickup' : 'Delivery'} - Order #${order.id}`,
          description: address.street,
          isDriver: false,
          isPickup,
          sequence: index + 1,
        };
      })
    ];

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
          {markers.map((marker) => (
            <Marker
              key={marker.id}
              coordinate={marker.coordinate}
              title={marker.title}
              description={marker.description}
              pinColor={marker.isDriver ? COLORS.info : (marker.isPickup ? COLORS.success : COLORS.primary)}
            >
              <View style={[
                styles.marker,
                marker.isDriver && styles.driverMarker,
                marker.isPickup && !marker.isDriver && styles.pickupMarker,
                !marker.isPickup && !marker.isDriver && styles.deliveryMarker
              ]}>
                {marker.isDriver ? (
                  <Icon name="person" size={16} color={COLORS.text.inverse} />
                ) : (
                  <Text style={styles.markerNumber}>{marker.sequence}</Text>
                )}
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

  const renderRouteStats = () => (
    <View style={styles.statsCard}>
      <Text style={styles.statsTitle}>Route Summary</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{eligibleOrders.length}</Text>
          <Text style={styles.statLabel}>Stops</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalDistance.toFixed(1)}km</Text>
          <Text style={styles.statLabel}>Distance</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{Math.round(totalDuration)}min</Text>
          <Text style={styles.statLabel}>Est. Time</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            ${eligibleOrders.reduce((sum, order) => sum + order.deliveryFee, 0).toFixed(2)}
          </Text>
          <Text style={styles.statLabel}>Total Earnings</Text>
        </View>
      </View>
    </View>
  );

  const renderOptimizeButton = () => (
    <View style={styles.actionContainer}>
      <TouchableOpacity
        style={[
          styles.optimizeButton,
          (isOptimizing || eligibleOrders.length < 2) && styles.disabledButton
        ]}
        onPress={handleOptimizeRoute}
        disabled={isOptimizing || eligibleOrders.length < 2}
      >
        {isOptimizing ? (
          <Text style={styles.optimizeButtonText}>Optimizing...</Text>
        ) : (
          <>
            <Icon name="route" size={20} color={COLORS.text.inverse} />
            <Text style={styles.optimizeButtonText}>Optimize Route</Text>
          </>
        )}
      </TouchableOpacity>

      {optimizedOrders.length > 0 && (
        <TouchableOpacity
          style={styles.navigationButton}
          onPress={() => navigation.navigate('Navigation' as never, { multiOrder: true } as never)}
        >
          <Icon name="navigation" size={20} color={COLORS.text.inverse} />
          <Text style={styles.navigationButtonText}>Start Navigation</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={globalStyles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Route Optimization</Text>
        <Text style={styles.headerSubtitle}>
          Optimize your route for {eligibleOrders.length} orders
        </Text>
      </View>

      {renderMap()}
      {renderRouteStats()}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.ordersList}>
          <Text style={styles.listTitle}>Orders in Route</Text>
          {eligibleOrders.map((order, index) => renderOrderCard(order, index))}
        </View>

        {renderOptimizeButton()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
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
  mapContainer: {
    height: height * 0.3,
  },
  map: {
    flex: 1,
  },
  marker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverMarker: {
    backgroundColor: COLORS.info,
  },
  pickupMarker: {
    backgroundColor: COLORS.success,
  },
  deliveryMarker: {
    backgroundColor: COLORS.primary,
  },
  markerNumber: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
  },
  statsCard: {
    backgroundColor: COLORS.card,
    margin: SPACING.md,
    borderRadius: 12,
    padding: SPACING.md,
  },
  statsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
  },
  content: {
    flex: 1,
  },
  ordersList: {
    padding: SPACING.md,
  },
  listTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  orderNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  orderNumberText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 2,
  },
  orderStatus: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  orderDistance: {
    alignItems: 'flex-end',
  },
  distanceText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  addressText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text.primary,
    marginLeft: SPACING.xs,
    flex: 1,
  },
  orderMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderAmount: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.success,
  },
  orderItems: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text.secondary,
  },
  actionContainer: {
    padding: SPACING.md,
  },
  optimizeButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  navigationButton: {
    backgroundColor: COLORS.success,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  disabledButton: {
    backgroundColor: COLORS.text.disabled,
  },
  optimizeButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    marginLeft: SPACING.sm,
  },
  navigationButtonText: {
    color: COLORS.text.inverse,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    marginLeft: SPACING.sm,
  },
});

export default RouteOptimizationScreen;