import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import TrackingService from '../tracking/tracking.service';
import LocationSyncService from './locationSync.service';
import LocationMilestoneService from './locationMilestone.service';
import { tripService } from '../trip/trip.service';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define the task name
export const LOCATION_TRACKING_TASK_NAME = 'triplink-location-tracking';

// Define the task handler
TaskManager.defineTask(LOCATION_TRACKING_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error('Location tracking task error:', error);
    return;
  }
  
  if (!data) {
    console.warn('Location tracking task received no data');
    return;
  }

  // Get the location data
  const { locations } = data as { locations: Location.LocationObject[] };
  
  if (!locations || locations.length === 0) {
    return;
  }

  try {
    // Get the trip ID from storage
    // In a real implementation, you would need to store the tripId somewhere accessible to the background task
    // This is a simplified example
    const tripId = await getCurrentTripId();
    
    if (!tripId) {
      console.warn('No active trip ID found for background location updates');
      return;
    }

    // Process locations as a batch using the sync service
    const locationData = locations.map(location => ({
      ...location,
      batteryLevel: 0.5, // Placeholder - in a real app, you'd get the actual battery level
      tripId,
      timestamp: location.timestamp
    }));
    
    // Queue the locations for syncing
    await LocationSyncService.queueLocationUpdates(locationData);
    
    // Try to sync immediately if possible
    await LocationSyncService.syncQueuedLocations();
    
    // Check for milestones with the most recent location
    if (locations.length > 0) {
      const mostRecentLocation = locations[locations.length - 1];
      
      // Check if we've reached any milestones
      const reachedMilestone = await LocationMilestoneService.checkMilestones(
        tripId,
        mostRecentLocation.coords.latitude,
        mostRecentLocation.coords.longitude
      );

      if (reachedMilestone && reachedMilestone.triggersStatusUpdate && reachedMilestone.newStatus) {
        // Update trip status
        try {
          await tripService.updateTripStatus(tripId, reachedMilestone.newStatus);
        } catch (error) {
          console.error('Failed to update trip status from background task:', error);
        }
      }
    }
  } catch (error) {
    console.error('Failed to process background location updates:', error);
  }
});

// Helper function to get the current trip ID from AsyncStorage
async function getCurrentTripId(): Promise<number | null> {
  try {
    const tripIdString = await AsyncStorage.getItem('@triplink:current_trip_id');
    return tripIdString ? parseInt(tripIdString, 10) : null;
  } catch (error) {
    console.error('Failed to get current trip ID:', error);
    return null;
  }
}

// Register the background task
export async function registerLocationBackgroundTask(): Promise<boolean> {
  try {
    await Location.startLocationUpdatesAsync(LOCATION_TRACKING_TASK_NAME, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 60000, // 1 minute
      distanceInterval: 10, // 10 meters
      foregroundService: {
        notificationTitle: "TripLink is tracking your location",
        notificationBody: "Location tracking is active for your current trip",
        notificationColor: "#2196F3",
      },
      // Only include if you need background tracking
      showsBackgroundLocationIndicator: true,
    });
    return true;
  } catch (error) {
    console.error('Failed to register background location task:', error);
    return false;
  }
}

// Unregister the background task
export async function unregisterLocationBackgroundTask(): Promise<boolean> {
  try {
    await Location.stopLocationUpdatesAsync(LOCATION_TRACKING_TASK_NAME);
    return true;
  } catch (error) {
    console.error('Failed to unregister background location task:', error);
    return false;
  }
}