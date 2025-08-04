import AsyncStorage from '@react-native-async-storage/async-storage';
import { OfflineQueueService } from '../../../src/services/offline/offlineQueue.service';
import { ApiService } from '../../../src/services/api.service';
import NetInfo from '@react-native-community/netinfo';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('../../../src/services/api.service');
jest.mock('@react-native-community/netinfo');

describe('OfflineQueueService', () => {
  let offlineQueueService: OfflineQueueService;
  let mockApiService: jest.Mocked<ApiService>;
  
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
    
    // Mock ApiService
    mockApiService = {
      post: jest.fn().mockResolvedValue({ success: true }),
      get: jest.fn().mockResolvedValue({ success: true }),
      put: jest.fn().mockResolvedValue({ success: true }),
      delete: jest.fn().mockResolvedValue({ success: true }),
      setToken: jest.fn(),
      clearToken: jest.fn(),
      clearCache: jest.fn(),
      invalidateCache: jest.fn(),
      registerNotificationToken: jest.fn(),
      updateNotificationPreferences: jest.fn(),
      getNotificationPreferences: jest.fn()
    } as unknown as jest.Mocked<ApiService>;
    
    // Mock AsyncStorage
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockQueuedActions));
    
    // Mock NetInfo
    (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
    
    // Initialize the service
    offlineQueueService = OfflineQueueService.getInstance();
  });
  
  describe('getInstance', () => {
    it('should return the same instance when called multiple times', () => {
      const instance1 = OfflineQueueService.getInstance();
      const instance2 = OfflineQueueService.getInstance();
      
      expect(instance1).toBe(instance2);
    });
  });
  
  describe('initialize', () => {
    it('should load queued actions from storage', async () => {
      await offlineQueueService.initialize();
      
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('offline_actions');
      expect(offlineQueueService['queuedActions']).toEqual(mockQueuedActions);
    });
    
    it('should use empty array if no actions are stored', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      
      await offlineQueueService.initialize();
      
      expect(offlineQueueService['queuedActions']).toEqual([]);
    });
    
    it('should handle invalid JSON', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('invalid json');
      
      await offlineQueueService.initialize();
      
      expect(offlineQueueService['queuedActions']).toEqual([]);
    });
  });
  
  describe('addToQueue', () => {
    it('should add an action to the queue', async () => {
      await offlineQueueService.initialize();
      
      const endpoint = '/api/trips/789/status';
      const method = 'PUT';
      const data = { status: 'COMPLETED' };
      const priority = 1;
      
      const actionId = await offlineQueueService.addToQueue(endpoint, method, data, priority);
      
      expect(actionId).toBeDefined();
      expect(offlineQueueService['queuedActions'].length).toBe(3);
      expect(offlineQueueService['queuedActions'][2]).toEqual(expect.objectContaining({
        id: actionId,
        endpoint,
        method,
        data,
        priority,
        retryCount: 0
      }));
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'offline_actions',
        expect.any(String)
      );
    });
  });
  
  describe('processQueue', () => {
    it('should process all queued actions when online', async () => {
      await offlineQueueService.initialize();
      
      // Mock API service methods
      const apiMethods = {
        'GET': mockApiService.get,
        'POST': mockApiService.post,
        'PUT': mockApiService.put,
        'DELETE': mockApiService.delete
      };
      
      await offlineQueueService.processQueue(mockApiService);
      
      // Should have processed both actions
      expect(apiMethods['PUT']).toHaveBeenCalledWith(
        mockQueuedActions[0].endpoint,
        mockQueuedActions[0].data
      );
      expect(apiMethods['POST']).toHaveBeenCalledWith(
        mockQueuedActions[1].endpoint,
        mockQueuedActions[1].data
      );
      
      // Queue should be empty after processing
      expect(offlineQueueService['queuedActions'].length).toBe(0);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'offline_actions',
        '[]'
      );
    });
    
    it('should not process queue when offline', async () => {
      await offlineQueueService.initialize();
      
      // Mock offline status
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      await offlineQueueService.processQueue(mockApiService);
      
      // Should not have processed any actions
      expect(mockApiService.put).not.toHaveBeenCalled();
      expect(mockApiService.post).not.toHaveBeenCalled();
      
      // Queue should remain unchanged
      expect(offlineQueueService['queuedActions'].length).toBe(2);
    });
    
    it('should handle API errors and increment retry count', async () => {
      await offlineQueueService.initialize();
      
      // Mock API error for the first action
      mockApiService.put.mockRejectedValueOnce(new Error('API Error'));
      
      await offlineQueueService.processQueue(mockApiService);
      
      // Should have attempted to process both actions
      expect(mockApiService.put).toHaveBeenCalled();
      expect(mockApiService.post).toHaveBeenCalled();
      
      // First action should remain in queue with incremented retry count
      expect(offlineQueueService['queuedActions'].length).toBe(1);
      expect(offlineQueueService['queuedActions'][0].id).toBe(mockQueuedActions[0].id);
      expect(offlineQueueService['queuedActions'][0].retryCount).toBe(1);
      
      // Second action should be removed from queue
      expect(offlineQueueService['queuedActions'].find(a => a.id === mockQueuedActions[1].id)).toBeUndefined();
    });
    
    it('should remove actions that exceed max retry count', async () => {
      await offlineQueueService.initialize();
      
      // Set retry count to max
      offlineQueueService['queuedActions'][0].retryCount = 5;
      
      // Mock API error
      mockApiService.put.mockRejectedValueOnce(new Error('API Error'));
      
      await offlineQueueService.processQueue(mockApiService);
      
      // Action should be removed despite error due to max retries
      expect(offlineQueueService['queuedActions'].find(a => a.id === mockQueuedActions[0].id)).toBeUndefined();
    });
  });
  
  describe('getQueuedActions', () => {
    it('should return all queued actions', async () => {
      await offlineQueueService.initialize();
      
      const actions = offlineQueueService.getQueuedActions();
      
      expect(actions).toEqual(mockQueuedActions);
    });
  });
  
  describe('removeAction', () => {
    it('should remove an action from the queue', async () => {
      await offlineQueueService.initialize();
      
      await offlineQueueService.removeAction(mockQueuedActions[0].id);
      
      expect(offlineQueueService['queuedActions'].length).toBe(1);
      expect(offlineQueueService['queuedActions'][0].id).toBe(mockQueuedActions[1].id);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'offline_actions',
        expect.any(String)
      );
    });
    
    it('should do nothing if action ID does not exist', async () => {
      await offlineQueueService.initialize();
      
      await offlineQueueService.removeAction('non-existent-id');
      
      expect(offlineQueueService['queuedActions'].length).toBe(2);
    });
  });
  
  describe('clearAllActions', () => {
    it('should clear all queued actions', async () => {
      await offlineQueueService.initialize();
      
      await offlineQueueService.clearAllActions();
      
      expect(offlineQueueService['queuedActions'].length).toBe(0);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'offline_actions',
        '[]'
      );
    });
  });
  
  describe('getQueueSize', () => {
    it('should return the number of queued actions', async () => {
      await offlineQueueService.initialize();
      
      const size = offlineQueueService.getQueueSize();
      
      expect(size).toBe(2);
    });
    
    it('should return 0 if queue is empty', async () => {
      await offlineQueueService.initialize();
      await offlineQueueService.clearAllActions();
      
      const size = offlineQueueService.getQueueSize();
      
      expect(size).toBe(0);
    });
  });
});