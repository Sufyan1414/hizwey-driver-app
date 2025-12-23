import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  LOCATION_CONFIG, 
  STORAGE_KEYS, 
  ERROR_MESSAGES 
} from '../constants';
import { DriverLocation } from '../types';
import { socketService } from './socketService';
import { apiService } from './apiService';

class LocationService {
  private isTracking = false;
  private currentLocation: DriverLocation | null = null;
  private locationSubscription: Location.LocationSubscription | null = null;
  private lastUpdateTime: number = 0;
  private updateInterval: number = LOCATION_CONFIG.updateInterval;

  constructor() {
    this.setupTaskManager();
  }

  private setupTaskManager(): void {
    if (Platform.OS === 'android') {
      TaskManager.defineTask(
        LOCATION_CONFIG.backgroundRequirements.taskName,
        ({ data, error }) => {
          if (error) {
            console.error('Background location task error:', error);
            return;
          }

          if (data) {
            const { locations } = data as any;
            if (locations && locations.length > 0) {
              this.handleLocationUpdate(locations[0], true);
            }
          }
        }
      );
    }
  }

  async requestPermissions(): Promise<boolean> {
    try {
      // Request foreground permissions
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      
      if (foregroundStatus !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Permission Required',
          text2: 'Location permission is required for the app to function',
        });
        return false;
      }

      // Request background permissions for Android 10+
      if (Platform.OS === 'android') {
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
        
        if (backgroundStatus !== 'granted') {
          console.warn('Background location permission denied');
        }
      }

      return true;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      Toast.show({
        type: 'error',
        text1: 'Permission Error',
        text2: 'Unable to request location permissions',
      });
      return false;
    }
  }

  async getCurrentLocation(): Promise<DriverLocation | null> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) return null;

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 10,
      });

      const driverLocation: DriverLocation = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || undefined,
        heading: location.coords.heading || undefined,
        speed: location.coords.speed || undefined,
        timestamp: new Date().toISOString(),
      };

      this.currentLocation = driverLocation;
      return driverLocation;
    } catch (error) {
      console.error('Error getting current location:', error);
      Toast.show({
        type: 'error',
        text1: 'Location Error',
        text2: ERROR_MESSAGES.LOCATION_ERROR,
      });
      return null;
    }
  }

  async startLocationTracking(interval?: number): Promise<void> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) return;

      this.updateInterval = interval || LOCATION_CONFIG.updateInterval;
      this.isTracking = true;

      // Start background tracking for Android
      if (Platform.OS === 'android') {
        await Location.startLocationUpdatesAsync(
          LOCATION_CONFIG.backgroundRequirements.taskName,
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: this.updateInterval,
            distanceInterval: LOCATION_CONFIG.distanceInterval,
            foregroundService: {
              notificationTitle: 'Driver App',
              notificationBody: 'Tracking your location for delivery updates',
              notificationColor: '#007AFF',
            },
          }
        );
      }

      // Start foreground tracking
      await this.startForegroundTracking();

      Toast.show({
        type: 'success',
        text1: 'Location Tracking',
        text2: 'Started location tracking',
      });

    } catch (error) {
      console.error('Error starting location tracking:', error);
      this.isTracking = false;
      Toast.show({
        type: 'error',
        text1: 'Tracking Error',
        text2: 'Unable to start location tracking',
      });
    }
  }

  private async startForegroundTracking(): Promise<void> {
    try {
      this.locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: this.updateInterval,
          distanceInterval: LOCATION_CONFIG.distanceInterval,
        },
        (location) => {
          this.handleLocationUpdate(location, false);
        }
      );
    } catch (error) {
      console.error('Error starting foreground tracking:', error);
      throw error;
    }
  }

  private async handleLocationUpdate(location: Location.LocationObject, isBackground: boolean): Promise<void> {
    const currentTime = Date.now();
    
    // Throttle updates to prevent too frequent API calls
    if (currentTime - this.lastUpdateTime < this.updateInterval) {
      return;
    }

    this.lastUpdateTime = currentTime;

    const driverLocation: DriverLocation = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy || undefined,
      heading: location.coords.heading || undefined,
      speed: location.coords.speed || undefined,
      timestamp: new Date().toISOString(),
    };

    this.currentLocation = driverLocation;

    // Save to local storage
    await this.saveLocationToStorage(driverLocation);

    // Send to backend
    await this.updateBackendLocation(driverLocation);

    // Send real-time update via socket
    socketService.sendLocationUpdate(driverLocation);

    // Emit location update event
    this.emitLocationUpdate(driverLocation, isBackground);
  }

  private async saveLocationToStorage(location: DriverLocation): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.DRIVER_LOCATION, JSON.stringify(location));
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_LOCATION_UPDATE, Date.now().toString());
    } catch (error) {
      console.error('Error saving location to storage:', error);
    }
  }

  private async updateBackendLocation(location: DriverLocation): Promise<void> {
    try {
      await apiService.updateDriverLocation(location);
    } catch (error) {
      console.error('Error updating backend location:', error);
    }
  }

  private emitLocationUpdate(location: DriverLocation, isBackground: boolean): void {
    // Emit custom event for components to listen
    const event = new CustomEvent('locationUpdate', { 
      detail: { location, isBackground } 
    });
    window.dispatchEvent(event);
  }

  async stopLocationTracking(): Promise<void> {
    try {
      this.isTracking = false;

      if (this.locationSubscription) {
        this.locationSubscription.remove();
        this.locationSubscription = null;
      }

      if (Platform.OS === 'android') {
        await Location.stopLocationUpdatesAsync(
          LOCATION_CONFIG.backgroundRequirements.taskName
        );
      }

      Toast.show({
        type: 'info',
        text1: 'Location Tracking',
        text2: 'Stopped location tracking',
      });

    } catch (error) {
      console.error('Error stopping location tracking:', error);
    }
  }

  getCurrentDriverLocation(): DriverLocation | null {
    return this.currentLocation;
  }

  isLocationTracking(): boolean {
    return this.isTracking;
  }

  async getCachedLocation(): Promise<DriverLocation | null> {
    try {
      const locationStr = await AsyncStorage.getItem(STORAGE_KEYS.DRIVER_LOCATION);
      if (locationStr) {
        return JSON.parse(locationStr);
      }
    } catch (error) {
      console.error('Error getting cached location:', error);
    }
    return null;
  }

  async calculateDistanceTo(
    targetLatitude: number, 
    targetLongitude: number
  ): Promise<number | null> {
    try {
      const currentLocation = await this.getCurrentLocation();
      if (!currentLocation) return null;

      return this.calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        targetLatitude,
        targetLongitude
      );
    } catch (error) {
      console.error('Error calculating distance:', error);
      return null;
    }
  }

  private calculateDistance(
    lat1: number, 
    lon1: number, 
    lat2: number, 
    lon2: number
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in kilometers
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  async getAddressFromCoordinates(
    latitude: number, 
    longitude: number
  ): Promise<string | null> {
    try {
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (reverseGeocode.length > 0) {
        const address = reverseGeocode[0];
        return `${address.street || ''} ${address.city || ''} ${address.region || ''}`.trim();
      }
    } catch (error) {
      console.error('Error getting address from coordinates:', error);
    }
    return null;
  }

  async getCoordinatesFromAddress(address: string): Promise<{ latitude: number; longitude: number } | null> {
    try {
      const geocode = await Location.geocodeAsync(address);
      
      if (geocode.length > 0) {
        const location = geocode[0];
        return {
          latitude: location.latitude,
          longitude: location.longitude,
        };
      }
    } catch (error) {
      console.error('Error getting coordinates from address:', error);
    }
    return null;
  }

  async checkLocationServices(): Promise<boolean> {
    try {
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        Toast.show({
          type: 'error',
          text1: 'Location Services Disabled',
          text2: 'Please enable location services to continue',
        });
      }
      return enabled;
    } catch (error) {
      console.error('Error checking location services:', error);
      return false;
    }
  }

  // High accuracy mode for critical deliveries
  async enableHighAccuracyMode(): Promise<void> {
    this.updateInterval = 5000; // 5 seconds
    if (this.isTracking) {
      await this.stopLocationTracking();
      await this.startLocationTracking(this.updateInterval);
    }
  }

  // Low accuracy mode for battery optimization
  async enableLowAccuracyMode(): Promise<void> {
    this.updateInterval = 60000; // 1 minute
    if (this.isTracking) {
      await this.stopLocationTracking();
      await this.startLocationTracking(this.updateInterval);
    }
  }
}

export const locationService = new LocationService();
export default locationService;