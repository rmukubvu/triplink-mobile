import { ApiService } from '../api.service';
import { ENDPOINTS } from '../../constants/api';

export interface Shipment {
  id: number;
  bookingReference: string;
  status: 'PENDING' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
  originCity: string;
  originState: string;
  destinationCity: string;
  destinationState: string;
  pickupAddress: string;
  deliveryAddress: string;
  description: string;
  pickupDate: string;
  estimatedDelivery: string;
  actualDelivery?: string;
  carrierId: number;
  carrierName: string;
  tripId: number;
  currentLatitude?: number;
  currentLongitude?: number;
  lastLocationUpdate?: string;
  trackingEnabled: boolean;
  statusHistory: StatusUpdate[];
}

export interface StatusUpdate {
  id: number;
  status: string;
  timestamp: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  notes?: string;
}

export interface ShipmentFilters {
  status?: string;
  search?: string;
  sortBy?: 'pickupDate' | 'estimatedDelivery' | 'status';
  sortOrder?: 'asc' | 'desc';
}

class ShipmentService {
  private apiService: ApiService;

  constructor() {
    this.apiService = new ApiService();
  }

  async getShipments(filters?: ShipmentFilters, forceRefresh = false): Promise<Shipment[]> {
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

    return this.apiService.get<Shipment[]>(
      `${ENDPOINTS.SHIPMENTS}${queryParams}`,
      { 
        useCache: true, 
        forceRefresh,
        cacheTTL: 15 * 60 * 1000 // 15 minutes cache
      }
    );
  }

  async getShipmentById(shipmentId: number, forceRefresh = false): Promise<Shipment> {
    return this.apiService.get<Shipment>(
      `${ENDPOINTS.SHIPMENT_DETAIL(shipmentId)}`,
      { 
        useCache: true, 
        forceRefresh,
        cacheTTL: 5 * 60 * 1000 // 5 minutes cache
      }
    );
  }

  async getShipmentTracking(shipmentId: number, forceRefresh = false): Promise<any> {
    return this.apiService.get<any>(
      `${ENDPOINTS.SHIPMENT_TRACKING(shipmentId)}`,
      { 
        useCache: true, 
        forceRefresh,
        cacheTTL: 2 * 60 * 1000 // 2 minutes cache for tracking data
      }
    );
  }

  async getShipmentStatusHistory(shipmentId: number, forceRefresh = false): Promise<StatusUpdate[]> {
    return this.apiService.get<StatusUpdate[]>(
      `${ENDPOINTS.SHIPMENT_STATUS_HISTORY(shipmentId)}`,
      { 
        useCache: true, 
        forceRefresh,
        cacheTTL: 10 * 60 * 1000 // 10 minutes cache
      }
    );
  }
  
  /**
   * Invalidate all shipment-related cache
   */
  async invalidateCache(): Promise<void> {
    await this.apiService.invalidateCache('shipments');
  }
}

export const shipmentService = new ShipmentService();