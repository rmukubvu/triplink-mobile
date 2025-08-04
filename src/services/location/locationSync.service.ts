import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, AppState, AppStateStatus } from 'react-native';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import * as FileSystem from 'expo-file-system';
import TrackingService from '../tracking/tracking.service';
import { LocationData } from './locationTracking.service';

// Constants
const LOCATION_QUEUE_KEY = '@triplink:location_queue';
const LOCATION_BATCH_SIZE = 20;
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY = 5000; // 5 seconds
const MAX_QUEUE_SIZE = 1000; // Prevent excessive storage usage

// Types
interface LocationBatch {
  tripId: number;
  locations: Array<{
    latitude: number;
    longitude: number;
    altitude?: number;
    speed?: number;
    heading?: number;
    accuracy?: number;
    timestamp: string;
    batteryLevel?: number;
  }>;
}

interface SyncStats {
  lastSyncTime: number;
  totalSynced: number;
  failedSyncs: number;
  currentQueueSize: number;
}

class LocationSyncService {
  private isOnline: boolean = true;
  private isSyncing: boolean = false;
  private syncStats: SyncStats = {
    lastSyncTime: 0,
    totalSynced: 0,
    failedSyncs: 0,
    currentQueueSize: 0,
  };
  private retryTimeouts: NodeJS.Timeout[] = [];

  constructor() {
    this.setupNetworkListeners();
    this.setupAppStateListeners();
    this.loadQueueStats();
  }

  /**
   * Set up network connectivity listeners
   */
  private setupNetworkListeners(): void {
    // Subscribe to network info updates
    NetInfo.addEventListener(this.handleNetworkChange);
    
    // Initial check
    NetInfo.fetch().then(this.handleNetworkChange);
  }

  /**
   * Handle network state changes
   */
  private handleNetworkChange = (state: NetInfoState): void => {
    const wasOnline = this.isOnline;
    this.isOnline = state.isConnected ?? false;
    
    // If we just came back online, try to sync
    if (!wasOnline && this.isOnline) {
      this.syncQueuedLocations();
    }
  };

  /**
   * Set up app state listeners to sync when app comes to foreground
   */
  private setupAppStateListeners(): void {
    AppState.addEventListener('change', this.handleAppStateChange);
  }

  /**
   * Handle app state changes
   */
  private handleAppStateChange = (nextAppState: AppStateStatus): void => {
    if (nextAppState === 'active') {
      // App came to foreground, try to sync
      this.syncQueuedLocations();
    }
  };

  /**
   * Load queue statistics from storage
   */
  private async loadQueueStats(): Promise<void> {
    try {
      const statsJson = await AsyncStorage.getItem('@triplink:location_sync_stats');
      if (statsJson) {
        this.syncStats = { ...this.syncStats, ...JSON.parse(statsJson) };
      }
      
      // Get current queue size
      const queue = await this.getLocationQueue();
      this.syncStats.currentQueueSize = queue.length;
      
      // Save updated stats
      this.saveQueueStats();
    } catch (error) {
      console.error('Failed to load queue stats:', error);
    }
  }

  /**
   * Save queue statistics to storage
   */
  private async saveQueueStats(): Promise<void> {
    try {
      await AsyncStorage.setItem('@triplink:location_sync_stats', JSON.stringify(this.syncStats));
    } catch (error) {
      console.error('Failed to save queue stats:', error);
    }
  }

  /**
   * Get the current location queue from storage
   */
  private async getLocationQueue(): Promise<LocationData[]> {
    try {
      const queueJson = await AsyncStorage.getItem(LOCATION_QUEUE_KEY);
      return queueJson ? JSON.parse(queueJson) : [];
    } catch (error) {
      console.error('Failed to get location queue:', error);
      return [];
    }
  }

  /**
   * Save the location queue to storage
   */
  private async saveLocationQueue(queue: LocationData[]): Promise<void> {
    try {
      await AsyncStorage.setItem(LOCATION_QUEUE_KEY, JSON.stringify(queue));
      this.syncStats.currentQueueSize = queue.length;
      await this.saveQueueStats();
    } catch (error) {
      console.error('Failed to save location queue:', error);
    }
  }

  /**
   * Add a location update to the queue
   */
  public async queueLocationUpdate(location: LocationData): Promise<void> {
    try {
      const queue = await this.getLocationQueue();
      
      // Enforce maximum queue size to prevent excessive storage usage
      if (queue.length >= MAX_QUEUE_SIZE) {
        // Remove oldest entries to make room
        queue.splice(0, queue.length - MAX_QUEUE_SIZE + 1);
      }
      
      // Add new location to queue
      queue.push(location);
      
      // Save updated queue
      await this.saveLocationQueue(queue);
      
      // Try to sync if we're online
      if (this.isOnline && !this.isSyncing) {
        this.syncQueuedLocations();
      }
    } catch (error) {
      console.error('Failed to queue location update:', error);
    }
  }

  /**
   * Add multiple location updates to the queue
   */
  public async queueLocationUpdates(locations: LocationData[]): Promise<void> {
    if (!locations.length) return;
    
    try {
      const queue = await this.getLocationQueue();
      
      // Enforce maximum queue size
      const totalSize = queue.length + locations.length;
      if (totalSize > MAX_QUEUE_SIZE) {
        // If we need to remove items, keep the most recent ones
        if (queue.length > totalSize - MAX_QUEUE_SIZE) {
          queue.splice(0, totalSize - MAX_QUEUE_SIZE);
        } else {
          // If the queue is already small, just add the most recent locations
          const startIdx = Math.max(0, locations.length - (MAX_QUEUE_SIZE - queue.length));
          queue.push(...locations.slice(startIdx));
          await this.saveLocationQueue(queue);
          return;
        }
      }
      
      // Add new locations to queue
      queue.push(...locations);
      
      // Save updated queue
      await this.saveLocationQueue(queue);
      
      // Try to sync if we're online
      if (this.isOnline && !this.isSyncing) {
        this.syncQueuedLocations();
      }
    } catch (error) {
      console.error('Failed to queue location updates:', error);
    }
  }

  /**
   * Sync queued locations with the backend
   */
  public async syncQueuedLocations(): Promise<boolean> {
    if (this.isSyncing) {
      return false; // Already syncing
    }
    
    try {
      this.isSyncing = true;
      
      // Check if we're online
      const networkState = await NetInfo.fetch();
      if (!networkState.isConnected) {
        this.isSyncing = false;
        return false;
      }
      
      // Get the queue
      const queue = await this.getLocationQueue();
      if (!queue.length) {
        this.isSyncing = false;
        return true; // Nothing to sync
      }
      
      // Group locations by trip ID for batching
      const locationsByTrip: Record<number, LocationData[]> = {};
      queue.forEach(location => {
        if (!location.tripId) return;
        
        if (!locationsByTrip[location.tripId]) {
          locationsByTrip[location.tripId] = [];
        }
        locationsByTrip[location.tripId].push(location);
      });
      
      // Process each trip's locations
      const tripIds = Object.keys(locationsByTrip).map(Number);
      let successCount = 0;
      let failCount = 0;
      
      for (const tripId of tripIds) {
        const tripLocations = locationsByTrip[tripId];
        
        // Process in batches
        for (let i = 0; i < tripLocations.length; i += LOCATION_BATCH_SIZE) {
          const batch = tripLocations.slice(i, i + LOCATION_BATCH_SIZE);
          
          try {
            // Prepare batch for API
            const locationBatch: LocationBatch = {
              tripId,
              locations: batch.map(loc => ({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                altitude: loc.coords.altitude || undefined,
                speed: loc.coords.speed || undefined,
                heading: loc.coords.heading || undefined,
                accuracy: loc.coords.accuracy || undefined,
                timestamp: new Date(loc.timestamp).toISOString(),
                batteryLevel: loc.batteryLevel,
              })),
            };
            
            // Send batch to backend
            // Note: This assumes the backend has a batch endpoint. If not, we'd need to send individually.
            await TrackingService.updateLocationBatch(locationBatch);
            
            // Mark these as successfully synced
            successCount += batch.length;
          } catch (error) {
            console.error(`Failed to sync location batch for trip ${tripId}:`, error);
            failCount += batch.length;
            
            // Schedule a retry for this batch
            this.scheduleRetry(batch);
          }
        }
      }
      
      // Update queue - remove successfully synced locations
      if (successCount > 0) {
        const newQueue = queue.slice(successCount);
        await this.saveLocationQueue(newQueue);
        
        // Update sync stats
        this.syncStats.lastSyncTime = Date.now();
        this.syncStats.totalSynced += successCount;
        await this.saveQueueStats();
      }
      
      if (failCount > 0) {
        this.syncStats.failedSyncs += 1;
        await this.saveQueueStats();
      }
      
      this.isSyncing = false;
      return successCount > 0;
    } catch (error) {
      console.error('Failed to sync queued locations:', error);
      this.isSyncing = false;
      return false;
    }
  }

  /**
   * Schedule a retry for failed location updates
   */
  private scheduleRetry(locations: LocationData[], attempt: number = 1): void {
    if (attempt > MAX_RETRY_ATTEMPTS) {
      console.warn(`Max retry attempts (${MAX_RETRY_ATTEMPTS}) reached for location batch`);
      return;
    }
    
    // Exponential backoff
    const delay = RETRY_DELAY * Math.pow(2, attempt - 1);
    
    const timeout = setTimeout(async () => {
      // Remove this timeout from the list
      this.retryTimeouts = this.retryTimeouts.filter(t => t !== timeout);
      
      try {
        // Check if we're online
        const networkState = await NetInfo.fetch();
        if (!networkState.isConnected) {
          // We're offline, queue these locations again
          this.queueLocationUpdates(locations);
          return;
        }
        
        // Group by trip ID
        const locationsByTrip: Record<number, LocationData[]> = {};
        locations.forEach(location => {
          if (!location.tripId) return;
          
          if (!locationsByTrip[location.tripId]) {
            locationsByTrip[location.tripId] = [];
          }
          locationsByTrip[location.tripId].push(location);
        });
        
        // Try to sync each batch
        for (const tripId of Object.keys(locationsByTrip).map(Number)) {
          const tripLocations = locationsByTrip[tripId];
          
          try {
            // Prepare batch for API
            const locationBatch: LocationBatch = {
              tripId,
              locations: tripLocations.map(loc => ({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                altitude: loc.coords.altitude || undefined,
                speed: loc.coords.speed || undefined,
                heading: loc.coords.heading || undefined,
                accuracy: loc.coords.accuracy || undefined,
                timestamp: new Date(loc.timestamp).toISOString(),
                batteryLevel: loc.batteryLevel,
              })),
            };
            
            // Send batch to backend
            await TrackingService.updateLocationBatch(locationBatch);
          } catch (error) {
            console.error(`Retry failed for location batch (attempt ${attempt}):`, error);
            
            // Schedule another retry if we haven't reached the limit
            if (attempt < MAX_RETRY_ATTEMPTS) {
              this.scheduleRetry(tripLocations, attempt + 1);
            } else {
              // Add back to the queue as a last resort
              this.queueLocationUpdates(tripLocations);
            }
          }
        }
      } catch (error) {
        console.error(`Error during location sync retry (attempt ${attempt}):`, error);
      }
    }, delay);
    
    // Keep track of timeouts so we can clear them if needed
    this.retryTimeouts.push(timeout);
  }

  /**
   * Compress location data to reduce payload size
   * This is a simple implementation - in a real app, you might use more sophisticated compression
   */
  private compressLocationData(locations: LocationData[]): string {
    // Convert to a more compact format
    const compactLocations = locations.map(loc => ({
      t: loc.timestamp, // timestamp
      la: loc.coords.latitude, // latitude
      lo: loc.coords.longitude, // longitude
      a: loc.coords.altitude, // altitude
      s: loc.coords.speed, // speed
      h: loc.coords.heading, // heading
      ac: loc.coords.accuracy, // accuracy
      b: loc.batteryLevel, // battery
      i: loc.tripId, // trip ID
    }));
    
    // Convert to JSON string
    return JSON.stringify(compactLocations);
  }

  /**
   * Get sync statistics
   */
  public getSyncStats(): SyncStats {
    return { ...this.syncStats };
  }

  /**
   * Clear all queued locations
   */
  public async clearQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(LOCATION_QUEUE_KEY, JSON.stringify([]));
      this.syncStats.currentQueueSize = 0;
      await this.saveQueueStats();
    } catch (error) {
      console.error('Failed to clear location queue:', error);
    }
  }

  /**
   * Clean up resources
   */
  public cleanup(): void {
    // Clear any pending retries
    this.retryTimeouts.forEach(clearTimeout);
    this.retryTimeouts = [];
    
    // Remove listeners
    NetInfo.removeAllListeners();
    AppState.removeEventListener('change', this.handleAppStateChange);
  }
}

export default new LocationSyncService();