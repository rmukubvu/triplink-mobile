import AsyncStorage from '@react-native-async-storage/async-storage';
import { isWithinGeofence } from '../../utils/location/locationUtils';
import { tripService, Trip } from '../trip/trip.service';
import TrackingService from '../tracking/tracking.service';

// Constants
const MILESTONE_STORAGE_KEY = '@triplink:milestones';
const GEOFENCE_RADIUS_KM = 0.5; // 500 meters

// Types
export interface Milestone {
  id: string;
  tripId: number;
  type: 'PICKUP' | 'DELIVERY' | 'WAYPOINT' | 'ORIGIN' | 'DESTINATION';
  latitude: number;
  longitude: number;
  radius: number; // in kilometers
  name: string;
  description?: string;
  status: 'PENDING' | 'REACHED' | 'SKIPPED';
  triggersStatusUpdate: boolean;
  newStatus?: string;
  timestamp?: string;
}

export interface TripMilestones {
  tripId: number;
  milestones: Milestone[];
}

class LocationMilestoneService {
  private tripMilestones: Record<number, Milestone[]> = {};
  private isInitialized: boolean = false;

  constructor() {
    this.loadMilestones();
  }

  /**
   * Load milestones from storage
   */
  private async loadMilestones(): Promise<void> {
    try {
      const milestonesJson = await AsyncStorage.getItem(MILESTONE_STORAGE_KEY);
      if (milestonesJson) {
        const milestones: TripMilestones[] = JSON.parse(milestonesJson);
        milestones.forEach(tm => {
          this.tripMilestones[tm.tripId] = tm.milestones;
        });
      }
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to load milestones:', error);
    }
  }

  /**
   * Save milestones to storage
   */
  private async saveMilestones(): Promise<void> {
    try {
      const milestones: TripMilestones[] = Object.keys(this.tripMilestones).map(tripId => ({
        tripId: parseInt(tripId, 10),
        milestones: this.tripMilestones[parseInt(tripId, 10)],
      }));
      await AsyncStorage.setItem(MILESTONE_STORAGE_KEY, JSON.stringify(milestones));
    } catch (error) {
      console.error('Failed to save milestones:', error);
    }
  }

  /**
   * Initialize milestones for a trip
   */
  public async initializeTripMilestones(tripId: number): Promise<void> {
    try {
      // Wait for initialization to complete
      if (!this.isInitialized) {
        await new Promise<void>(resolve => {
          const checkInit = () => {
            if (this.isInitialized) {
              resolve();
            } else {
              setTimeout(checkInit, 100);
            }
          };
          checkInit();
        });
      }

      // Check if milestones already exist for this trip
      if (this.tripMilestones[tripId] && this.tripMilestones[tripId].length > 0) {
        return;
      }

      // Fetch trip details
      const trip = await tripService.getTripById(tripId);
      if (!trip) {
        throw new Error(`Trip not found: ${tripId}`);
      }

      // Create milestones for the trip
      const milestones: Milestone[] = [];

      // Add origin milestone
      if (trip.originCity && trip.originState) {
        // In a real app, you would geocode the city/state to get coordinates
        // For this example, we'll use the current location as a placeholder
        const currentLocation = await TrackingService.getCurrentLocation(tripId);
        if (currentLocation) {
          milestones.push({
            id: `origin-${tripId}`,
            tripId,
            type: 'ORIGIN',
            latitude: currentLocation.latitude - 0.01, // Offset for demo purposes
            longitude: currentLocation.longitude - 0.01,
            radius: GEOFENCE_RADIUS_KM,
            name: `${trip.originCity}, ${trip.originState}`,
            description: 'Trip origin',
            status: 'PENDING',
            triggersStatusUpdate: true,
            newStatus: 'IN_TRANSIT',
          });
        }
      }

      // Add destination milestone
      if (trip.destinationCity && trip.destinationState) {
        // In a real app, you would geocode the city/state to get coordinates
        // For this example, we'll use the current location as a placeholder
        const currentLocation = await TrackingService.getCurrentLocation(tripId);
        if (currentLocation) {
          milestones.push({
            id: `destination-${tripId}`,
            tripId,
            type: 'DESTINATION',
            latitude: currentLocation.latitude + 0.01, // Offset for demo purposes
            longitude: currentLocation.longitude + 0.01,
            radius: GEOFENCE_RADIUS_KM,
            name: `${trip.destinationCity}, ${trip.destinationState}`,
            description: 'Trip destination',
            status: 'PENDING',
            triggersStatusUpdate: true,
            newStatus: 'COMPLETED',
          });
        }
      }

      // Add pickup and delivery milestones for each load
      if (trip.loads && trip.loads.length > 0) {
        trip.loads.forEach((load, index) => {
          // In a real app, you would geocode the addresses to get coordinates
          // For this example, we'll use the current location as a placeholder
          const currentLocation = trip.currentLatitude && trip.currentLongitude
            ? { latitude: trip.currentLatitude, longitude: trip.currentLongitude }
            : null;

          if (currentLocation) {
            // Pickup milestone
            milestones.push({
              id: `pickup-${load.id}`,
              tripId,
              type: 'PICKUP',
              latitude: currentLocation.latitude - 0.005 - (index * 0.002), // Offset for demo purposes
              longitude: currentLocation.longitude - 0.005 - (index * 0.002),
              radius: GEOFENCE_RADIUS_KM,
              name: `Pickup: ${load.bookingReference}`,
              description: load.pickupAddress,
              status: 'PENDING',
              triggersStatusUpdate: false,
            });

            // Delivery milestone
            milestones.push({
              id: `delivery-${load.id}`,
              tripId,
              type: 'DELIVERY',
              latitude: currentLocation.latitude + 0.005 + (index * 0.002), // Offset for demo purposes
              longitude: currentLocation.longitude + 0.005 + (index * 0.002),
              radius: GEOFENCE_RADIUS_KM,
              name: `Delivery: ${load.bookingReference}`,
              description: load.deliveryAddress,
              status: 'PENDING',
              triggersStatusUpdate: false,
            });
          }
        });
      }

      // Store the milestones
      this.tripMilestones[tripId] = milestones;
      await this.saveMilestones();
    } catch (error) {
      console.error(`Failed to initialize milestones for trip ${tripId}:`, error);
    }
  }

  /**
   * Check if a location is within any milestone geofence
   */
  public async checkMilestones(
    tripId: number,
    latitude: number,
    longitude: number
  ): Promise<Milestone | null> {
    try {
      // Wait for initialization to complete
      if (!this.isInitialized) {
        await new Promise<void>(resolve => {
          const checkInit = () => {
            if (this.isInitialized) {
              resolve();
            } else {
              setTimeout(checkInit, 100);
            }
          };
          checkInit();
        });
      }

      // Get milestones for this trip
      const milestones = this.tripMilestones[tripId];
      if (!milestones || milestones.length === 0) {
        return null;
      }

      // Check each pending milestone
      for (const milestone of milestones) {
        if (milestone.status !== 'PENDING') {
          continue;
        }

        // Check if within geofence
        const isWithin = isWithinGeofence(
          latitude,
          longitude,
          milestone.latitude,
          milestone.longitude,
          milestone.radius
        );

        if (isWithin) {
          // Mark milestone as reached
          milestone.status = 'REACHED';
          milestone.timestamp = new Date().toISOString();
          await this.saveMilestones();

          // Return the reached milestone
          return milestone;
        }
      }

      return null;
    } catch (error) {
      console.error(`Failed to check milestones for trip ${tripId}:`, error);
      return null;
    }
  }

  /**
   * Get all milestones for a trip
   */
  public getMilestones(tripId: number): Milestone[] {
    return this.tripMilestones[tripId] || [];
  }

  /**
   * Get pending milestones for a trip
   */
  public getPendingMilestones(tripId: number): Milestone[] {
    const milestones = this.tripMilestones[tripId] || [];
    return milestones.filter(m => m.status === 'PENDING');
  }

  /**
   * Get reached milestones for a trip
   */
  public getReachedMilestones(tripId: number): Milestone[] {
    const milestones = this.tripMilestones[tripId] || [];
    return milestones.filter(m => m.status === 'REACHED');
  }

  /**
   * Reset milestones for a trip
   */
  public async resetMilestones(tripId: number): Promise<void> {
    delete this.tripMilestones[tripId];
    await this.saveMilestones();
  }

  /**
   * Clear all milestones
   */
  public async clearAllMilestones(): Promise<void> {
    this.tripMilestones = {};
    await AsyncStorage.removeItem(MILESTONE_STORAGE_KEY);
  }
}

export default new LocationMilestoneService();