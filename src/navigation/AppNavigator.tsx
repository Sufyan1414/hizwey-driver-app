import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Toast from 'react-native-toast-message';

// Redux
import { useSelector } from 'react-redux';
import { store } from '../store';
import { RootState } from '../store';

// Services
import { socketService } from '../services/socketService';
import { locationService } from '../services/locationService';

// Screens
import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import OrdersScreen from '../screens/Orders/OrdersScreen';
import NavigationScreen from '../screens/Navigation/NavigationScreen';
import EarningsScreen from '../screens/Earnings/EarningsScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import SupportScreen from '../screens/Support/SupportScreen';
import OrderDetailsScreen from '../screens/Orders/OrderDetailsScreen';
import RouteOptimizationScreen from '../screens/Navigation/RouteOptimizationScreen';
import DeliveryConfirmationScreen from '../screens/Delivery/DeliveryConfirmationScreen';

// Components
import LoadingScreen from '../components/Common/LoadingScreen';

// Constants
import { COLORS } from '../constants';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Orders Stack Navigator
const OrdersStackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.primary,
        },
        headerTintColor: COLORS.text.inverse,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="OrdersMain" 
        component={OrdersScreen}
        options={{ title: 'My Orders' }}
      />
      <Stack.Screen 
        name="OrderDetails" 
        component={OrderDetailsScreen}
        options={{ title: 'Order Details' }}
      />
      <Stack.Screen 
        name="DeliveryConfirmation" 
        component={DeliveryConfirmationScreen}
        options={{ title: 'Confirm Delivery' }}
      />
    </Stack.Navigator>
  );
};

// Navigation Stack Navigator
const NavigationStackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.primary,
        },
        headerTintColor: COLORS.text.inverse,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="NavigationMain" 
        component={NavigationScreen}
        options={{ title: 'Navigation' }}
      />
      <Stack.Screen 
        name="RouteOptimization" 
        component={RouteOptimizationScreen}
        options={{ title: 'Optimize Route' }}
      />
    </Stack.Navigator>
  );
};

// Bottom Tab Navigator
const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'Dashboard':
              iconName = 'dashboard';
              break;
            case 'OrdersTab':
              iconName = 'assignment';
              break;
            case 'NavigationTab':
              iconName = 'navigation';
              break;
            case 'Earnings':
              iconName = 'account-balance-wallet';
              break;
            case 'Profile':
              iconName = 'person';
              break;
            default:
              iconName = 'help';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.text.secondary,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen}
        options={{ tabBarLabel: 'Home' }}
      />
      <Tab.Screen 
        name="OrdersTab" 
        component={OrdersStackNavigator}
        options={{ tabBarLabel: 'Orders' }}
      />
      <Tab.Screen 
        name="NavigationTab" 
        component={NavigationStackNavigator}
        options={{ tabBarLabel: 'Route' }}
      />
      <Tab.Screen 
        name="Earnings" 
        component={EarningsScreen}
        options={{ tabBarLabel: 'Earnings' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
};

// Main App Navigator
const AppNavigator = () => {
  const [isLoading, setIsLoading] = React.useState(true);

  useEffect(() => {
    initializeApp();
    
    // Cleanup on unmount
    return () => {
      socketService.disconnect();
    };
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize socket connection
      await socketService.connect();
      
      // Setup socket event listeners
      setupSocketListeners();
      
      // Start location tracking if driver is online
      const driverState = store.getState().driver;
      if (driverState.isOnline) {
        await locationService.startLocationTracking();
      }
      
    } catch (error) {
      console.error('App initialization error:', error);
      Toast.show({
        type: 'error',
        text1: 'Initialization Error',
        text2: 'Failed to initialize app services',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const setupSocketListeners = () => {
    // Order assignment events
    socketService.on('order_assigned', (data) => {
      // Update orders in Redux store
      store.dispatch({ type: 'orders/addAssignedOrder', payload: data.order });
      
      // Show notification
      Toast.show({
        type: 'info',
        text1: 'New Order Assigned',
        text2: `Order #${data.order.id} - Tap to view`,
        onPress: () => {
          // Navigate to order details
          // This would be handled by the navigation context
        },
      });
    });

    // Order updates
    socketService.on('order_updated', (data) => {
      store.dispatch({ type: 'orders/updateActiveOrder', payload: { orderId: data.order.id, updates: data.order } });
    });

    // Order cancellation
    socketService.on('order_cancelled', (data) => {
      store.dispatch({ type: 'orders/removeAssignedOrder', payload: data.orderId });
      
      Toast.show({
        type: 'warning',
        text1: 'Order Cancelled',
        text2: `Order #${data.orderId} has been cancelled`,
      });
    });

    // Route optimization
    socketService.on('route_optimized', (data) => {
      store.dispatch({ type: 'orders/setRoute', payload: data.route.orders });
      
      Toast.show({
        type: 'success',
        text1: 'Route Optimized',
        text2: `New route with ${data.route.orders.length} orders`,
      });
    });

    // Earnings updates
    socketService.on('earnings_update', (data) => {
      // Update earnings in Redux store
      store.dispatch({ type: 'earnings/updateEarnings', payload: data });
    });

    // Support updates
    socketService.on('support_update', (data) => {
      store.dispatch({ type: 'notifications/updateSupportTicket', payload: data.ticket });
      
      Toast.show({
        type: 'info',
        text1: 'Support Update',
        text2: 'You have a new support message',
      });
    });

    // System messages
    socketService.on('system_message', (data) => {
      Toast.show({
        type: 'info',
        text1: data.title || 'System Message',
        text2: data.message,
      });
    });
  };

  if (isLoading) {
    return <LoadingScreen message="Initializing app..." />;
  }

  return (
    <NavigationContainer>
      <BottomTabNavigator />
    </NavigationContainer>
  );
};

export default AppNavigator;