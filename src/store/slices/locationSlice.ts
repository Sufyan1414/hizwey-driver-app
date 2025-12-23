import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DriverLocation } from '../../types';
import { LOCATION_CONFIG } from '../../constants';

interface LocationState {
  currentLocation: DriverLocation | null;
  isTracking: boolean;
  isLoading: boolean;
  error: string | null;
  accuracy: 'high' | 'balanced' | 'low';
  updateInterval: number;
  permissionStatus: 'granted' | 'denied' | 'undetermined';
  lastUpdateTime: string | null;
  locationHistory: DriverLocation[];
  watchId: string | null;
}

const initialState: LocationState = {
  currentLocation: null,
  isTracking: false,
  isLoading: false,
  error: null,
  accuracy: 'balanced',
  updateInterval: LOCATION_CONFIG.updateInterval,
  permissionStatus: 'undetermined',
  lastUpdateTime: null,
  locationHistory: [],
  watchId: null,
};

const locationSlice = createSlice({
  name: 'location',
  initialState,
  reducers: {
    // Current location actions
    setCurrentLocation: (state, action: PayloadAction<DriverLocation>) => {
      state.currentLocation = action.payload;
      state.lastUpdateTime = new Date().toISOString();
      
      // Add to history (keep last 50 locations)
      state.locationHistory.push(action.payload);
      if (state.locationHistory.length > 50) {
        state.locationHistory = state.locationHistory.slice(-50);
      }
    },
    
    updateLocation: (state, action: PayloadAction<Partial<DriverLocation>>) => {
      if (state.currentLocation) {
        state.currentLocation = { ...state.currentLocation, ...action.payload };
        state.lastUpdateTime = new Date().toISOString();
      }
    },
    
    // Tracking state actions
    setTracking: (state, action: PayloadAction<boolean>) => {
      state.isTracking = action.payload;
    },
    
    // Permission actions
    setPermissionStatus: (state, action: PayloadAction<'granted' | 'denied' | 'undetermined'>) => {
      state.permissionStatus = action.payload;
    },
    
    // Accuracy actions
    setAccuracy: (state, action: PayloadAction<'high' | 'balanced' | 'low'>) => {
      state.accuracy = action.payload;
      
      // Update interval based on accuracy
      const intervals = {
        high: 5000, // 5 seconds
        balanced: 30000, // 30 seconds
        low: 60000, // 1 minute
      };
      state.updateInterval = intervals[action.payload];
    },
    
    // Update interval actions
    setUpdateInterval: (state, action: PayloadAction<number>) => {
      state.updateInterval = action.payload;
    },
    
    // Watch ID actions
    setWatchId: (state, action: PayloadAction<string | null>) => {
      state.watchId = action.payload;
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
    
    // History actions
    clearLocationHistory: (state) => {
      state.locationHistory = [];
    },
    
    setLocationHistory: (state, action: PayloadAction<DriverLocation[]>) => {
      state.locationHistory = action.payload.slice(-50); // Keep last 50
    },
    
    // Reset actions
    reset: (state) => {
      return {
        ...initialState,
        accuracy: state.accuracy, // Preserve accuracy setting
        updateInterval: state.updateInterval, // Preserve interval setting
      };
    },
    
    // High accuracy mode for critical deliveries
    enableHighAccuracy: (state) => {
      state.accuracy = 'high';
      state.updateInterval = 5000;
    },
    
    // Low accuracy mode for battery optimization
    enableLowAccuracy: (state) => {
      state.accuracy = 'low';
      state.updateInterval = 60000;
    },
  },
});

export const {
  setCurrentLocation,
  updateLocation,
  setTracking,
  setPermissionStatus,
  setAccuracy,
  setUpdateInterval,
  setWatchId,
  setLoading,
  setError,
  clearError,
  clearLocationHistory,
  setLocationHistory,
  reset: resetLocation,
  enableHighAccuracy,
  enableLowAccuracy,
} = locationSlice.actions;

export default locationSlice.reducer;

// Selectors
export const selectCurrentLocation = (state: { location: LocationState }) => state.location.currentLocation;
export const selectIsTracking = (state: { location: LocationState }) => state.location.isTracking;
export const selectLocationLoading = (state: { location: LocationState }) => state.location.isLoading;
export const selectLocationError = (state: { location: LocationState }) => state.location.error;
export const selectLocationAccuracy = (state: { location: LocationState }) => state.location.accuracy;
export const selectUpdateInterval = (state: { location: LocationState }) => state.location.updateInterval;
export const selectPermissionStatus = (state: { location: LocationState }) => state.location.permissionStatus;
export const selectLocationHistory = (state: { location: LocationState }) => state.location.locationHistory;
export const selectLastUpdateTime = (state: { location: LocationState }) => state.location.lastUpdateTime;
export const selectWatchId = (state: { location: LocationState }) => state.location.watchId;

// Complex selectors
export const selectLocationEnabled = (state: { location: LocationState }) =>
  state.location.permissionStatus === 'granted';

export const selectLocationData = (state: { location: LocationState }) => ({
  currentLocation: state.location.currentLocation,
  isTracking: state.location.isTracking,
  accuracy: state.location.accuracy,
  lastUpdate: state.location.lastUpdateTime,
});

export const selectRecentLocationHistory = (state: { location: LocationState }, minutes: number = 30) => {
  const cutoffTime = new Date(Date.now() - minutes * 60 * 1000).toISOString();
  return state.location.locationHistory.filter(location => location.timestamp > cutoffTime);
};

export const selectLocationStats = (state: { location: LocationState }) => {
  const history = state.location.locationHistory;
  if (history.length < 2) return null;
  
  const distances = [];
  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1];
    const curr = history[i];
    
    const distance = calculateDistance(
      prev.latitude, prev.longitude,
      curr.latitude, curr.longitude
    );
    distances.push(distance);
  }
  
  const totalDistance = distances.reduce((sum, d) => sum + d, 0);
  const averageAccuracy = history.reduce((sum, loc) => sum + (loc.accuracy || 0), 0) / history.length;
  
  return {
    totalDistance,
    averageAccuracy,
    updateCount: history.length,
    averageSpeed: distances.length > 0 ? 
      distances.reduce((sum, d) => sum + d, 0) / distances.length / (state.location.updateInterval / 1000) : 0,
  };
};

// Utility function to calculate distance between two points
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}