import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import LocationTrackingService, { TrackingSettings } from '../../services/location/locationTracking.service';
import { RootState } from '../store';

// Define the state type
interface TrackingState {
  isTracking: boolean;
  currentTripId: number | null;
  lastLocation: {
    latitude: number;
    longitude: number;
    timestamp: string;
  } | null;
  settings: TrackingSettings;
  permissionsGranted: {
    foreground: boolean;
    background: boolean;
  };
  error: string | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

// Initial state
const initialState: TrackingState = {
  isTracking: false,
  currentTripId: null,
  lastLocation: null,
  settings: {
    enabled: false,
    foregroundInterval: 10000,
    backgroundInterval: 60000,
    distanceInterval: 10,
    adaptiveModeEnabled: true,
  },
  permissionsGranted: {
    foreground: false,
    background: false,
  },
  error: null,
  status: 'idle',
};

// Async thunks
export const startTracking = createAsyncThunk(
  'tracking/startTracking',
  async (tripId: number, { rejectWithValue }) => {
    try {
      const success = await LocationTrackingService.startTracking(tripId);
      if (!success) {
        return rejectWithValue('Failed to start location tracking');
      }
      return tripId;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const stopTracking = createAsyncThunk(
  'tracking/stopTracking',
  async (_, { rejectWithValue }) => {
    try {
      await LocationTrackingService.stopTracking();
      return true;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const checkLocationPermissions = createAsyncThunk(
  'tracking/checkLocationPermissions',
  async () => {
    return await LocationTrackingService.checkPermissions();
  }
);

export const requestLocationPermissions = createAsyncThunk(
  'tracking/requestLocationPermissions',
  async (_, { rejectWithValue }) => {
    try {
      const granted = await LocationTrackingService.requestPermissions();
      if (!granted) {
        return rejectWithValue('Location permissions denied');
      }
      return await LocationTrackingService.checkPermissions();
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const updateTrackingSettings = createAsyncThunk(
  'tracking/updateSettings',
  async (settings: Partial<TrackingSettings>, { rejectWithValue }) => {
    try {
      await LocationTrackingService.updateSettings(settings);
      return settings;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

// Create the slice
const trackingSlice = createSlice({
  name: 'tracking',
  initialState,
  reducers: {
    setLastLocation: (state, action: PayloadAction<{
      latitude: number;
      longitude: number;
      timestamp: string;
    }>) => {
      state.lastLocation = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Start tracking
      .addCase(startTracking.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(startTracking.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.isTracking = true;
        state.currentTripId = action.payload;
      })
      .addCase(startTracking.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      
      // Stop tracking
      .addCase(stopTracking.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(stopTracking.fulfilled, (state) => {
        state.status = 'succeeded';
        state.isTracking = false;
        state.currentTripId = null;
      })
      .addCase(stopTracking.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      
      // Check permissions
      .addCase(checkLocationPermissions.fulfilled, (state, action) => {
        state.permissionsGranted = action.payload;
      })
      
      // Request permissions
      .addCase(requestLocationPermissions.fulfilled, (state, action) => {
        state.permissionsGranted = action.payload;
      })
      .addCase(requestLocationPermissions.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      
      // Update settings
      .addCase(updateTrackingSettings.fulfilled, (state, action) => {
        state.settings = { ...state.settings, ...action.payload };
      });
  },
});

// Export actions
export const { setLastLocation, clearError } = trackingSlice.actions;

// Export selectors
export const selectIsTracking = (state: RootState) => state.tracking.isTracking;
export const selectCurrentTripId = (state: RootState) => state.tracking.currentTripId;
export const selectLastLocation = (state: RootState) => state.tracking.lastLocation;
export const selectTrackingSettings = (state: RootState) => state.tracking.settings;
export const selectLocationPermissions = (state: RootState) => state.tracking.permissionsGranted;
export const selectTrackingError = (state: RootState) => state.tracking.error;
export const selectTrackingStatus = (state: RootState) => state.tracking.status;

// Export reducer
export default trackingSlice.reducer;