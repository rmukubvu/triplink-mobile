import { ApiService } from '../api.service';
import { ENDPOINTS } from '../../constants/api';

interface LocationUpdate {
  tripId: number;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  timestamp: string;
  batteryLevel?: number;
}

interface LocationBatch {
  tripId: number;
  locations: Array<Omit<LocationUpdate, 'tripId'>>;
}

interface TrackingHistory {
  locations: LocationUpdate[];
  milestones: any[]; // Define a proper type for milestones
}

class TrackingService {
  private apiService: ApiService;

  constructor() {
    this.apiService = new ApiService();
  }

  async updateLocation(tripId: number, location: Omit<LocationUpdate, 'tripId'>): Promise<any> {
    try {
      return await this.apiService.post(ENDPOINTS.TRACKING_LOCATION(tripId), location);
    } catch (error) {
      throw error;
    }
  }

  async getCurrentLocation(tripId: number): Promise<LocationUpdate> {
    try {
      return await this.apiService.get<LocationUpdate>(ENDPOINTS.TRACKING_CURRENT(tripId));
    } catch (error) {
      throw error;
    }
  }

  async getTrackingHistory(tripId: number): Promise<TrackingHistory> {
    try {
      return await this.apiService.get<TrackingHistory>(ENDPOINTS.TRACKING_HISTORY(tripId));
    } catch (error) {
      throw error;
    }
  }

  async getEta(tripId: number): Promise<{ eta: string; remainingDistance: number }> {
    try {
      return await this.apiService.get(ENDPOINTS.TRACKING_ETA(tripId));
    } catch (error) {
      throw error;
    }
  }

  async updateLocationBatch(batch: LocationBatch): Promise<any> {
    try {
      // Compress the data if it's a large batch
      const compressData = batch.locations.length > 10;
      const headers = compressData ? { 'Content-Encoding': 'gzip' } : undefined;
      
      return await this.apiService.post(
        ENDPOINTS.TRACKING_LOCATION_BATCH(batch.tripId), 
        batch.locations,
        { headers }
      );
    } catch (error) {
      throw error;
    }
  }
}

export default new TrackingService();