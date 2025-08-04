import { ApiService } from '../api.service';

export interface Trip {
  id: number;
  status: 'SCHEDULED' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED';
  originCity: string;
  originState: string;
  destinationCity: string;
  destinationState: string;
  departureDate: string;
  estimatedArrival: string;
  currentLatitude?: number;
  currentLongitude?: number;
  lastLocationUpdate?: string;
  trackingEnabled: boolean;
  loads: Load[];
}

export interface Load {
  id: number;
  bookingReference: string;
  status: string;
  shipperId: number;
  pickupAddress: string;
  deliveryAddress: string;
  description: string;
}

export interface TripFilters {
  status?: string;
  search?: string;
  sortBy?: 'departureDate' | 'estimatedArrival' | 'status';
  sortOrder?: 'asc' | 'desc';
}

class TripService {
  private apiService: ApiService;

  constructor() {
    this.apiService = new ApiService();
  }

  async getTrips(filters?: TripFilters, forceRefresh = false): Promise<Trip[]> {
    // Build query string from filters
    let queryParams = '';
    if (filters) {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.search) params.append('search', filters.search);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
      queryParams = `?${params.toString()}`;
    }

    return this.apiService.get<Trip[]>(
      `/api/trips${queryParams}`,
      { 
        useCache: true, 
        forceRefresh,
        cacheTTL: 15 * 60 * 1000 // 15 minutes cache
      }
    );
  }

  async getTripById(tripId: number, forceRefresh = false): Promise<Trip> {
    return this.apiService.get<Trip>(
      `/api/trips/${tripId}`,
      { 
        useCache: true, 
        forceRefresh,
        cacheTTL: 5 * 60 * 1000 // 5 minutes cache
      }
    );
  }

  async updateTripStatus(tripId: number, status: string): Promise<Trip> {
    const result = await this.apiService.put<Trip>(`/api/trips/${tripId}/status`, { status });
    
    // Invalidate trip-related cache after status update
    await this.apiService.invalidateCache('trips');
    
    return result;
  }
  
  /**
   * Invalidate all trip-related cache
   */
  async invalidateCache(): Promise<void> {
    await this.apiService.invalidateCache('trips');
  }
}

export const tripService = new TripService();