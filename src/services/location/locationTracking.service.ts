import * as Location from 'expo-location';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocationObject, LocationSubscription } from 'expo-location';
import TrackingService from '../tracking/tracking.service';
import LocationSyncService from './locationSync.service';
import LocationMilestoneService from './locationMilestone.service';
import { tripService } from '../trip/trip.service';

// Constants for tracking settings
const TRACKING_SETTINGS_KEY = '@triplink:tracking_settings';
const DEFAULT_FOREGROUND_INTERVAL = 10000; // 10 seconds
const DEFAULT_BACKGROUND_INTERVAL = 60000; // 1 minute
const DEFAULT_DISTANCE_INTERVAL = 10; // 10 meters
const LOW_BATTERY_THRESHOLD = 0.15; // 15%
const LOW_BATTERY_INTERVAL = 180000; // 3 minutes

// Types
export interface TrackingSettings {
  enabled: boolean;
  foregroundInterval: number;
  backgroundInterval: number;
  distanceInterval: number;
  adaptiveModeEnabled: boolean;
}

export interface LocationData extends LocationObject {
  batteryLevel?: number;
  timestamp: number;
  tripId?: number;
}

class LocationTrackingService {
  private isTracking: boolean = false;
  private locationSubscription: LocationSubscription | null = null;
  private tripId: number | null = null;
  private settings: TrackingSettings = {
    enabled: false,
    foregroundInterval: DEFAULT_FOREGROUND_INTERVAL,
    backgroundInterval: DEFAULT_BACKGROUND_INTERVAL,
    distanceInterval: DEFAULT_DISTANCE_INTERVAL,
    adaptiveModeEnabled: true,
  };
  private locationQueue: LocationData[] = [];
  private lastSyncTime: number = 0;
  private batteryLevel: number = 1.0;

  constructor() {
    this.loadSettings();
  }

  /**
   * Load tracking settings from AsyncStorage
   */
  private async loadSettings(): Promise<void> {
    try {
      const settingsJson = await AsyncStorage.getItem(TRACKING_SETTINGS_KEY);
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
    } catch (error) {
      console.error('Failed to load tracking settings:', error);
    }
  }

  /**
   * Save tracking settings to AsyncStorage
   */
  private async saveSettings(): Promise<void> {
    try {
      await AsyncStorage.setItem(TRACKING_SETTINGS_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error('Failed to save tracking settings:', error);
    }
  }

  /**
   * Update tracking settings
   */
  public async updateSettings(newSettings: Partial<TrackingSettings>): Promise<void> {
    this.settings = { ...this.settings, ...newSettings };
    await this.saveSettings();
    
    // If tracking is active, restart with new settings
    if (this.isTracking) {
      await this.stopTracking();
      await this.startTracking(this.tripId!);
    }
  }

  /**
   * Get current tracking settings
   */
  public getSettings(): TrackingSettings {
    return { ...this.settings };
  }

  /**
   * Request location permissions
   */
  public async requestPermissions(): Promise<boolean> {
    try {
      let foregroundPermission = await Location.requestForegroundPermissionsAsync();
      if (!foregroundPermission.granted) {
        return false;
      }

      // For background tracking, we need background permissions
      if (Platform.OS === 'android') {
        const backgroundPermission = await Location.requestBackgroundPermissionsAsync();
        return backgroundPermission.granted;
      }
      
      return true;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  /**
   * Check if location permissions are granted
   */
  public async checkPermissions(): Promise<{
    foreground: boolean;
    background: boolean;
  }> {
    try {
      const foreground = await Location.getForegroundPermissionsAsync();
      const background = await Location.getBackgroundPermissionsAsync();
      
      return {
        foreground: foreground.granted,
        background: background.granted,
      };
    } catch (error) {
      console.error('Error checking location permissions:', error);
      return {
        foreground: false,
        background: false,
      };
    }
  }

  /**
   * Start tracking location for a specific trip
   */
  public async startTracking(tripId: number): Promise<boolean> {
    if (this.isTracking) {
      return true; // Already tracking
    }

    try {
      // Check permissions
      const permissions = await this.checkPermissions();
      if (!permissions.foreground) {
        const granted = await this.requestPermissions();
        if (!granted) {
          return false;
        }
      }

      // Set trip ID
      this.tripId = tripId;
      
      // Store trip ID in AsyncStorage for background tasks
      await AsyncStorage.setItem('@triplink:current_trip_id', tripId.toString());
      
      // Get battery level if available
      if (Platform.OS !== 'web') {
        try {
          // Note: This is a placeholder. In a real app, you'd use a battery level API
          // For Expo, you might use expo-battery or a similar package
          this.batteryLevel = 1.0; // Default to 100%
        } catch (error) {
          console.warn('Could not get battery level:', error);
        }
      }

      // Initialize milestones for this trip
      await LocationMilestoneService.initializeTripMilestones(tripId);

      // Configure tracking options based on settings and battery level
      const trackingOptions = this.getTrackingOptions();

      // Start location updates
      await Location.startLocationUpdatesAsync('triplink-location-tracking', trackingOptions);
      
      // Subscribe to location updates in foreground
      this.locationSubscription = await Location.watchPositionAsync(
        trackingOptions,
        this.handleLocationUpdate
      );

      this.isTracking = true;
      return true;
    } catch (error) {
      console.error('Failed to start location tracking:', error);
      return false;
    }
  }

  /**
   * Stop tracking location
   */
  public async stopTracking(): Promise<void> {
    if (!this.isTracking) {
      return;
    }

    try {
      // Stop background task
      await Location.stopLocationUpdatesAsync('triplink-location-tracking');
      
      // Unsubscribe from location updates
      if (this.locationSubscription) {
        this.locationSubscription.remove();
        this.locationSubscription = null;
      }

      // Flush any remaining location data
      await this.syncLocationData();
      
      // Clear the current trip ID from AsyncStorage
      await AsyncStorage.removeItem('@triplink:current_trip_id');
      
      this.isTracking = false;
      this.tripId = null;
    } catch (error) {
      console.error('Failed to stop location tracking:', error);
    }
  }

  /**
   * Handle location update
   */
  private handleLocationUpdate = async (location: LocationObject): Promise<void> => {
    if (!this.tripId) return;

    const locationData: LocationData = {
      ...location,
      batteryLevel: this.batteryLevel,
      timestamp: new Date().getTime(),
      tripId: this.tripId,
    };

    // Add to queue
    this.locationQueue.push(locationData);

    // Check if we should sync based on queue size or time since last sync
    const now = new Date().getTime();
    const timeSinceLastSync = now - this.lastSyncTime;
    const shouldSync = 
      this.locationQueue.length >= 10 || // Batch size of 10
      timeSinceLastSync > 60000; // Or sync every minute

    if (shouldSync) {
      await this.syncLocationData();
    }

    // Check for milestones
    await this.checkMilestones(location);
  };

  /**
   * Check if the current location is within any milestone geofence
   */
  private async checkMilestones(location: LocationObject): Promise<void> {
    if (!this.tripId) return;

    try {
      // Check if we've reached any milestones
      const reachedMilestone = await LocationMilestoneService.checkMilestones(
        this.tripId,
        location.coords.latitude,
        location.coords.longitude
      );

      if (reachedMilestone && reachedMilestone.triggersStatusUpdate && reachedMilestone.newStatus) {
        // Update trip status
        console.log(`Milestone reached: ${reachedMilestone.name}. Updating status to ${reachedMilestone.newStatus}`);
        
        try {
          await tripService.updateTripStatus(this.tripId, reachedMilestone.newStatus);
          console.log(`Trip status updated to ${reachedMilestone.newStatus}`);
        } catch (error) {
          console.error('Failed to update trip status:', error);
        }
      }
    } catch (error) {
      console.error('Failed to check milestones:', error);
    }
  }

  /**
   * Sync location data with the backend
   */
  private async syncLocationData(): Promise<void> {
    if (this.locationQueue.length === 0) return;

    try {
      const locationsToSync = [...this.locationQueue];
      this.locationQueue = [];
      this.lastSyncTime = new Date().getTime();

      // Use the sync service to handle the location updates
      // This will handle batching, retries, and offline queueing
      await LocationSyncService.queueLocationUpdates(locationsToSync);
      
      // Try to sync immediately if possible
      LocationSyncService.syncQueuedLocations();
    } catch (error) {
      console.error('Failed to sync location data:', error);
      // Put the locations back in the queue to try again later
      this.locationQueue = [...this.locationQueue, ...this.locationQueue];
    }
  }

  /**
   * Get tracking options based on settings and battery level
   */
  private getTrackingOptions(): Location.LocationOptions {
    let interval = this.settings.foregroundInterval;
    
    // Adjust interval based on battery level if adaptive mode is enabled
    if (this.settings.adaptiveModeEnabled && this.batteryLevel < LOW_BATTERY_THRESHOLD) {
      interval = LOW_BATTERY_INTERVAL;
    }

    return {
      accuracy: Location.Accuracy.Balanced,
      distanceInterval: this.settings.distanceInterval,
      timeInterval: interval,
      foregroundService: {
        notificationTitle: "TripLink is tracking your location",
        notificationBody: "Location tracking is active for your current trip",
        notificationColor: "#2196F3",
      },
      // Only include Android-specific options on Android
      ...(Platform.OS === 'android' ? {
        // Android-specific options
      } : {}),
    };
  }

  /**
   * Check if tracking is currently active
   */
  public isTrackingActive(): boolean {
    return this.isTracking;
  }

  /**
   * Get the current trip ID being tracked
   */
  public getCurrentTripId(): number | null {
    return this.tripId;
  }

  /**
   * Force sync location data
   */
  public async forceSyncLocationData(): Promise<void> {
    await this.syncLocationData();
  }
}

export default new LocationTrackingService();