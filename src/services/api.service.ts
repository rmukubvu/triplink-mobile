import { API_BASE_URL } from '../constants/api';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../utils/storage/storageUtils';
import { store } from '../state/store';
import { refreshAuthToken, logoutUser } from '../state/slices/authSlice';
import { setOfflineStatus } from '../state/slices/cacheSlice';
import { CacheService } from './cache/cacheService';
import { OfflineQueueService } from './offline/offlineQueue.service';
import NetInfo from '@react-native-community/netinfo';

interface ApiError extends Error {
  status?: number;
  data?: any;
}

interface ApiRequestOptions {
  useCache?: boolean;
  cacheTTL?: number;
  forceRefresh?: boolean;
  queueOffline?: boolean;
  priority?: number;
}

// Check if device is online
export const isOnline = async (): Promise<boolean> => {
  const netInfo = await NetInfo.fetch();
  const online = netInfo.isConnected === true;
  
  // Update offline status in Redux store
  store.dispatch(setOfflineStatus(!online));
  
  return online;
};

// Generate cache key from request details
const generateCacheKey = (endpoint: string, method: string, data?: any): string => {
  const dataString = data ? JSON.stringify(data) : '';
  return `${method}_${endpoint}_${dataString}`;
};

// Initialize offline queue service
let offlineQueueService: OfflineQueueService | null = null;

// Get offline queue service instance
const getOfflineQueueService = async (): Promise<OfflineQueueService> => {
  if (!offlineQueueService) {
    offlineQueueService = OfflineQueueService.getInstance();
    await offlineQueueService.initialize();
  }
  return offlineQueueService;
};

// Generic API request method with token refresh and caching
export const apiRequest = async <T>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  data?: any,
  token?: string,
  retryWithRefresh: boolean = true,
  options: ApiRequestOptions = {}
): Promise<T> => {
  const { 
    useCache = true, 
    cacheTTL, 
    forceRefresh = false,
    queueOffline = true,
    priority = 1
  } = options;
  
  const cacheKey = generateCacheKey(endpoint, method, data);
  const fullEndpoint = `${API_BASE_URL}${endpoint}`;
  
  // For GET requests, try to get from cache first if not forcing refresh
  if (method === 'GET' && useCache && !forceRefresh) {
    const cachedData = await CacheService.get<T>(cacheKey);
    if (cachedData) {
      return cachedData;
    }
  }
  
  // Check network connectivity
  const online = await isOnline();
  if (!online) {
    // If offline and we have cached data, return it
    if (method === 'GET' && useCache) {
      const cachedData = await CacheService.get<T>(cacheKey);
      if (cachedData) {
        return cachedData;
      }
    }
    
    // If offline and it's a mutation request (POST, PUT, DELETE), queue it
    if (method !== 'GET' && queueOffline) {
      const queueService = await getOfflineQueueService();
      const actionId = await queueService.addToQueue(
        fullEndpoint,
        method,
        data,
        priority
      );
      
      // Return a mock response
      return {
        success: true,
        message: 'Action queued for processing when online',
        offlineActionId: actionId,
        _isOfflineQueued: true
      } as unknown as T;
    }
    
    // If offline and no cache or not queueable, throw error
    const error = new Error('No internet connection') as ApiError;
    error.status = 0;
    throw error;
  }

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    // Handle 401 Unauthorized - Token might be expired
    if (response.status === 401 && retryWithRefresh) {
      // Try to refresh the token
      try {
        await store.dispatch(refreshAuthToken()).unwrap();
        
        // Get the new token
        const newToken = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
        
        if (newToken) {
          // Retry the request with the new token
          return apiRequest(endpoint, method, data, newToken, false, options);
        } else {
          throw new Error('Token refresh failed');
        }
      } catch (refreshError) {
        // If refresh fails, logout and throw error
        await store.dispatch(logoutUser());
        const error = new Error('Authentication failed. Please login again.') as ApiError;
        error.status = 401;
        throw error;
      }
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.message || `API Error: ${response.status}`) as ApiError;
      error.status = response.status;
      error.data = errorData;
      throw error;
    }
    
    // For 204 No Content responses
    if (response.status === 204) {
      return {} as T;
    }
    
    const responseData = await response.json();
    
    // Cache successful GET responses
    if (method === 'GET' && useCache) {
      await CacheService.set(cacheKey, responseData, cacheTTL);
    }
    
    // Invalidate related cache entries for non-GET requests
    if (method !== 'GET') {
      // Extract the base resource from the endpoint (e.g., '/trips/123' -> 'trips')
      const resource = endpoint.split('/')[1];
      if (resource) {
        await CacheService.invalidateByPattern(resource);
      }
    }
    
    return responseData;
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
};

// API service class
export class ApiService {
  private token: string | null = null;

  constructor() {
    // Try to load token from secure storage on initialization
    this.loadToken();
  }

  private async loadToken() {
    try {
      const token = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
      if (token) {
        this.token = token;
      }
    } catch (error) {
      console.error('Failed to load token:', error);
    }
  }

  setToken(token: string) {
    this.token = token;
  }

  clearToken() {
    this.token = null;
  }

  async get<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(endpoint, 'GET', undefined, this.token || undefined, true, options);
  }

  async post<T>(endpoint: string, data: any, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(endpoint, 'POST', data, this.token || undefined, true, options);
  }

  async put<T>(endpoint: string, data: any, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(endpoint, 'PUT', data, this.token || undefined, true, options);
  }

  async delete<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(endpoint, 'DELETE', undefined, this.token || undefined, true, options);
  }
  
  /**
   * Clear all cached API responses
   */
  async clearCache(): Promise<void> {
    await CacheService.clear();
  }
  
  /**
   * Invalidate cache for a specific resource
   * @param resource Resource name (e.g., 'trips', 'shipments')
   */
  async invalidateCache(resource: string): Promise<void> {
    await CacheService.invalidateByPattern(resource);
  }
  
  /**
   * Register push notification token with backend
   * @param userId User ID
   * @param token Push notification token
   * @param deviceType Device type (iOS or Android)
   */
  async registerNotificationToken(userId: number, token: string, deviceType: string): Promise<any> {
    return this.post(`/api/users/${userId}/notification-token`, {
      token,
      deviceType,
      timestamp: new Date().toISOString()
    }, {
      queueOffline: true, // Queue if offline
      priority: 2 // Higher priority than regular requests
    });
  }
  
  /**
   * Update notification preferences
   * @param userId User ID
   * @param preferences Notification preferences
   */
  async updateNotificationPreferences(userId: number, preferences: any): Promise<any> {
    return this.put(`/api/users/${userId}/notification-preferences`, preferences);
  }
  
  /**
   * Get notification preferences
   * @param userId User ID
   */
  async getNotificationPreferences(userId: number): Promise<any> {
    return this.get(`/api/users/${userId}/notification-preferences`);
  }
}