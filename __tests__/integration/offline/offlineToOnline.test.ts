import { ApiService, isOnline } from '../../../src/services/api.service';
import { OfflineQueueService } from '../../../src/services/offline/offlineQueue.service';
import { CacheService } from '../../../src/services/cache/cacheService';
import NetInfo from '@react-native-community/netinfo';
import MockServer from '../mockServer';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../../src/utils/storage/storageUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock dependencies
jest.mock('@react-native-community/netinfo');
jest.mock('expo-secure-store');
jest.mock('@react-native-async-storage/async-storage');
jest.mock('../../../src/services/cache/cacheService');

// Override fetch to use our mock server
global.fetch = jest.fn().mockImplementation((url, options) => {
  const endpoint = url.toString().replace(/^.*\/api/, '/api');
  const method = options?.method || 'GET';
  const data = options?.body ? JSON.parse(options.body) : undefined;
  const token = options?.headers?.Authorization?.replace('Bearer ', '');
  
  return MockServer.handleRequest(endpoint, method, data, token)
    .then(response => ({
      ok: true,
      status: 200,
      json: () => Promise.resolve(response)
    }))
    .catch(error => ({
      ok: false,
      status: error.status || 500,
      json: () => Promise.resolve(error)
    }));
});

describe('Offline to Online Transition Tests', () => {
  let apiService: ApiService;
  let offlineQueueService: OfflineQueueService;
  
  const mockQueuedActions = [
    {
      id: '1',
      endpoint: '/api/trips/123/status',
      method: 'PUT',
      data: { status: 'IN_TRANSIT' },
      timestamp: Date.now() - 1000,
      priority: 1,
      retryCount: 0
    },
    {
      id: '2',
      endpoint: '/api/trips/456/tracking/location',
      method: 'POST',
      data: { latitude: 37.7749, longitude: -122.4194 },
      timestamp: Date.now() - 2000,
      priority: 2,
      retryCount: 0
    }
  ];
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset singleton instance
    // @ts-ignore - accessing private static property for testing
    OfflineQueueService.instance = null;
    
    // Mock SecureStore
    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
      if (key === STORAGE_KEYS.AUTH_TOKEN) return Promise.resolve('mock-auth-token');
      if (key === STORAGE_KEYS.REFRESH_TOKEN) return Promise.resolve('mock-refresh-token');
      return Promise.resolve(null);
    });
    
    // Mock AsyncStorage
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key) => {
      if (key === 'offline_actions') return Promise.resolve(JSON.stringify(mockQueuedActions));
      return Promise.resolve(null);
    });
    
    // Mock NetInfo - start offline
    (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
    
    // Mock CacheService
    (CacheService.get as jest.Mock).mockImplementation((key) => {
      if (key.includes('trips')) {
        return Promise.resolve([
          {
            id: 101,
            status: 'SCHEDULED',
            originCity: 'Los Angeles',
            originState: 'CA',
            destinationCity: 'San Francisco',
            destinationState: 'CA'
          }
        ]);
      }
      return Promise.resolve(null);
    });
    
    // Initialize services
    apiService = new ApiService();
    offlineQueueService = OfflineQueueService.getInstance();
  });
  
  describe('Offline Mode Detection', () => {
    it('should detect offline mode', async () => {
      const online = await isOnline();
      
      expect(NetInfo.fetch).toHaveBeenCalled();
      expect(online).toBe(false);
    });
    
    it('should detect online mode after network change', async () => {
      // Change to online
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
      
      const online = await isOnline();
      
      expect(online).toBe(true);
    });
  });
  
  describe('Offline Data Access', () => {
    it('should return cached data when offline', async () => {
      // Ensure we're offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      const trips = await apiService.get('/api/users/1/trips');
      
      // Should not make a network request
      expect(global.fetch).not.toHaveBeenCalled();
      
      // Should return cached data
      expect(Array.isArray(trips)).toBe(true);
      expect(trips[0]).toHaveProperty('id', 101);
    });
    
    it('should queue mutations when offline', async () => {
      // Ensure we're offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      // Initialize offline queue
      await offlineQueueService.initialize();
      
      // Mock addToQueue
      const addToQueueSpy = jest.spyOn(offlineQueueService, 'addToQueue');
      
      // Make a mutation request
      const response = await apiService.put('/api/trips/101/status', { status: 'IN_TRANSIT' });
      
      // Should not make a network request
      expect(global.fetch).not.toHaveBeenCalled();
      
      // Should add to queue
      expect(addToQueueSpy).toHaveBeenCalled();
      
      // Should return a mock response
      expect(response).toHaveProperty('_isOfflineQueued', true);
    });
  });
  
  describe('Online Transition', () => {
    it('should process queued actions when going online', async () => {
      // Start offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      // Initialize offline queue
      await offlineQueueService.initialize();
      
      // Verify queue has items
      expect(offlineQueueService.getQueueSize()).toBe(2);
      
      // Mock processQueue
      const processQueueSpy = jest.spyOn(offlineQueueService, 'processQueue');
      
      // Go online
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
      
      // Process queue
      await offlineQueueService.processQueue(apiService);
      
      // Should have called processQueue
      expect(processQueueSpy).toHaveBeenCalled();
      
      // Should have made network requests
      expect(global.fetch).toHaveBeenCalledTimes(2);
      
      // Queue should be empty
      expect(offlineQueueService.getQueueSize()).toBe(0);
    });
    
    it('should handle conflicts during sync', async () => {
      // Start offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      // Initialize offline queue
      await offlineQueueService.initialize();
      
      // Mock a failed request for the first action
      global.fetch = jest.fn()
        .mockImplementationOnce((url, options) => {
          return Promise.resolve({
            ok: false,
            status: 409, // Conflict
            json: () => Promise.resolve({
              message: 'Conflict detected',
              currentStatus: 'COMPLETED'
            })
          });
        })
        .mockImplementation((url, options) => {
          const endpoint = url.toString().replace(/^.*\/api/, '/api');
          const method = options?.method || 'GET';
          const data = options?.body ? JSON.parse(options.body) : undefined;
          const token = options?.headers?.Authorization?.replace('Bearer ', '');
          
          return MockServer.handleRequest(endpoint, method, data, token)
            .then(response => ({
              ok: true,
              status: 200,
              json: () => Promise.resolve(response)
            }))
            .catch(error => ({
              ok: false,
              status: error.status || 500,
              json: () => Promise.resolve(error)
            }));
        });
      
      // Go online
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
      
      // Process queue
      await offlineQueueService.processQueue(apiService);
      
      // First action should have failed and been removed
      // Second action should have succeeded
      expect(offlineQueueService.getQueueSize()).toBe(0);
      
      // Should have made network requests for both actions
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });
  });
  
  describe('Data Synchronization', () => {
    it('should invalidate cache after successful sync', async () => {
      // Start offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      // Initialize offline queue
      await offlineQueueService.initialize();
      
      // Go online
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
      
      // Process queue
      await offlineQueueService.processQueue(apiService);
      
      // Should have invalidated cache for trips
      expect(CacheService.invalidateByPattern).toHaveBeenCalledWith('trips');
    });
    
    it('should fetch fresh data after going online', async () => {
      // Start offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      // Get cached data
      const cachedTrips = await apiService.get('/api/users/1/trips');
      
      // Go online
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
      
      // Force refresh
      const freshTrips = await apiService.get('/api/users/1/trips', { forceRefresh: true });
      
      // Should have made a network request
      expect(global.fetch).toHaveBeenCalled();
      
      // Should have updated cache
      expect(CacheService.set).toHaveBeenCalled();
    });
  });
  
  describe('Error Recovery', () => {
    it('should handle network errors during sync', async () => {
      // Start offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      // Initialize offline queue
      await offlineQueueService.initialize();
      
      // Mock a network error for the first action
      global.fetch = jest.fn()
        .mockImplementationOnce((url, options) => {
          return Promise.reject(new Error('Network error'));
        })
        .mockImplementation((url, options) => {
          const endpoint = url.toString().replace(/^.*\/api/, '/api');
          const method = options?.method || 'GET';
          const data = options?.body ? JSON.parse(options.body) : undefined;
          const token = options?.headers?.Authorization?.replace('Bearer ', '');
          
          return MockServer.handleRequest(endpoint, method, data, token)
            .then(response => ({
              ok: true,
              status: 200,
              json: () => Promise.resolve(response)
            }))
            .catch(error => ({
              ok: false,
              status: error.status || 500,
              json: () => Promise.resolve(error)
            }));
        });
      
      // Go online
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
      
      // Process queue
      await offlineQueueService.processQueue(apiService);
      
      // First action should have failed and been kept in the queue with retry count incremented
      // Second action should have succeeded
      expect(offlineQueueService.getQueueSize()).toBe(1);
      
      // The remaining action should have an incremented retry count
      const remainingActions = offlineQueueService.getQueuedActions();
      expect(remainingActions[0].retryCount).toBe(1);
    });
    
    it('should remove actions that exceed max retry count', async () => {
      // Start offline
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      // Initialize offline queue with an action that has max retries
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify([
        {
          ...mockQueuedActions[0],
          retryCount: 5 // Max retries
        }
      ]));
      
      await offlineQueueService.initialize();
      
      // Mock a network error
      global.fetch = jest.fn().mockImplementation((url, options) => {
        return Promise.reject(new Error('Network error'));
      });
      
      // Go online
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
      
      // Process queue
      await offlineQueueService.processQueue(apiService);
      
      // Action should be removed despite error due to max retries
      expect(offlineQueueService.getQueueSize()).toBe(0);
    });
  });
});