import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Driver, DriverLocation, VehicleInfo } from '../../types';

interface DriverState {
  profile: Driver | null;
  isOnline: boolean;
  isLoading: boolean;
  error: string | null;
  location: DriverLocation | null;
  autoAcceptEnabled: boolean;
  preferences: {
    notifications: boolean;
    soundEnabled: boolean;
    vibrationEnabled: boolean;
    mapStyle: string;
    units: 'metric' | 'imperial';
  };
}

const initialState: DriverState = {
  profile: null,
  isOnline: false,
  isLoading: false,
  error: null,
  location: null,
  autoAcceptEnabled: false,
  preferences: {
    notifications: true,
    soundEnabled: true,
    vibrationEnabled: true,
    mapStyle: 'standard',
    units: 'metric',
  },
};

const driverSlice = createSlice({
  name: 'driver',
  initialState,
  reducers: {
    // Profile actions
    setProfile: (state, action: PayloadAction<Driver>) => {
      state.profile = action.payload;
      state.isOnline = action.payload.isOnline;
    },
    
    updateProfile: (state, action: PayloadAction<Partial<Driver>>) => {
      if (state.profile) {
        state.profile = { ...state.profile, ...action.payload };
      }
    },
    
    // Status actions
    setOnlineStatus: (state, action: PayloadAction<boolean>) => {
      state.isOnline = action.payload;
      if (state.profile) {
        state.profile.isOnline = action.payload;
      }
    },
    
    // Location actions
    setLocation: (state, action: PayloadAction<DriverLocation>) => {
      state.location = action.payload;
    },
    
    updateLocation: (state, action: PayloadAction<Partial<DriverLocation>>) => {
      if (state.location) {
        state.location = { ...state.location, ...action.payload };
      }
    },
    
    // Auto-accept actions
    setAutoAccept: (state, action: PayloadAction<boolean>) => {
      state.autoAcceptEnabled = action.payload;
    },
    
    // Preferences actions
    updatePreferences: (state, action: PayloadAction<Partial<DriverState['preferences']>>) => {
      state.preferences = { ...state.preferences, ...action.payload };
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
    
    // Vehicle info actions
    updateVehicleInfo: (state, action: PayloadAction<VehicleInfo>) => {
      if (state.profile) {
        state.profile.vehicleInfo = action.payload;
      }
    },
    
    // Rating actions
    updateRating: (state, action: PayloadAction<number>) => {
      if (state.profile) {
        state.profile.rating = action.payload;
      }
    },
    
    // Reset actions
    reset: (state) => {
      return initialState;
    },
  },
});

export const {
  setProfile,
  updateProfile,
  setOnlineStatus,
  setLocation,
  updateLocation,
  setAutoAccept,
  updatePreferences,
  setLoading,
  setError,
  clearError,
  updateVehicleInfo,
  updateRating,
  reset: resetDriver,
} = driverSlice.actions;

export default driverSlice.reducer;

// Selectors
export const selectDriverProfile = (state: { driver: DriverState }) => state.driver.profile;
export const selectDriverStatus = (state: { driver: DriverState }) => state.driver.isOnline;
export const selectDriverLocation = (state: { driver: DriverState }) => state.driver.location;
export const selectDriverPreferences = (state: { driver: DriverState }) => state.driver.preferences;
export const selectAutoAccept = (state: { driver: DriverState }) => state.driver.autoAcceptEnabled;
export const selectDriverLoading = (state: { driver: DriverState }) => state.driver.isLoading;
export const selectDriverError = (state: { driver: DriverState }) => state.driver.error;