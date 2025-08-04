import { ApiService, apiRequest, isOnline } from '../../../src/services/api.service';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../../src/utils/storage/storageUtils';
import { CacheService } from '../../../src/services/cache/cacheService';
import NetInfo from '@react-native-community/netinfo';
import { store } from '../../../src/state/store';

// Mock dependencies
jest.mock('expo-secure-store');
jest.mock('@react-native-community/netinfo');
jest.mock('../../../src/services/cache/cacheService');
jest.mock('../../../src/state/store', () => ({
  store: {
    dispatch: jest.fn()
  }
}));

describe('API Service', () => {
  let apiService: ApiService;
  
  const mockToken = 'mock-token';
  const mockEndpoint = '/api/trips';
  const mockData = { status: 'IN_TRANSIT' };
  const mockResponse = { id: 123, status: 'IN_TRANSIT' };
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock SecureStore
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(mockToken);
    
    // Mock NetInfo
    (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
    
    // Mock CacheService
    (CacheService.get as jest.Mock).mockResolvedValue(null);
    (CacheService.set as jest.Mock).mockResolvedValue(undefined);
    (CacheService.invalidateByPattern as jest.Mock).mockResolvedValue(undefined);
    
    // Mock fetch
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue(mockResponse)
    });
    
    // Initialize API service
    apiService = new ApiService();
  });
  
  describe('isOnline', () => {
    it('should return true when connected', async () => {
      const result = await isOnline();
      
      expect(NetInfo.fetch).toHaveBeenCalled();
      expect(store.dispatch).toHaveBeenCalled();
      expect(result).toBe(true);
    });
    
    it('should return false when disconnected', async () => {
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      const result = await isOnline();
      
      expect(result).toBe(false);
    });
  });
  
  describe('apiRequest', () => {
    it('should make a successful API request', async () => {
      const result = await apiRequest<typeof mockResponse>(mockEndpoint, 'GET', undefined, mockToken);
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(mockEndpoint),
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': `Bearer ${mockToken}`
          })
        })
      );
      expect(result).toEqual(mockResponse);
    });
    
    it('should return cached data for GET requests', async () => {
      (CacheService.get as jest.Mock).mockResolvedValue(mockResponse);
      
      const result = await apiRequest<typeof mockResponse>(mockEndpoint, 'GET', undefined, mockToken);
      
      expect(global.fetch).not.toHaveBeenCalled();
      expect(result).toEqual(mockResponse);
    });
    
    it('should cache successful GET responses', async () => {
      await apiRequest<typeof mockResponse>(mockEndpoint, 'GET', undefined, mockToken);
      
      expect(CacheService.set).toHaveBeenCalledWith(
        expect.any(String),
        mockResponse,
        undefined
      );
    });
    
    it('should invalidate cache for non-GET requests', async () => {
      await apiRequest<typeof mockResponse>(mockEndpoint, 'POST', mockData, mockToken);
      
      expect(CacheService.invalidateByPattern).toHaveBeenCalled();
    });
    
    it('should handle offline mode for GET requests with cache', async () => {
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      (CacheService.get as jest.Mock).mockResolvedValue(mockResponse);
      
      const result = await apiRequest<typeof mockResponse>(mockEndpoint, 'GET', undefined, mockToken);
      
      expect(global.fetch).not.toHaveBeenCalled();
      expect(result).toEqual(mockResponse);
    });
    
    it('should queue offline mutations', async () => {
      (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: false });
      
      const result = await apiRequest<any>(mockEndpoint, 'POST', mockData, mockToken);
      
      expect(global.fetch).not.toHaveBeenCalled();
      expect(result).toHaveProperty('_isOfflineQueued', true);
    });
    
    it('should handle API errors', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: jest.fn().mockResolvedValue({ message: 'Bad request' })
      });
      
      await expect(apiRequest(mockEndpoint, 'GET', undefined, mockToken)).rejects.toThrow();
    });
    
    it('should handle token refresh on 401', async () => {
      // First call returns 401, second call succeeds
      global.fetch = jest.fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 401,
          json: jest.fn().mockResolvedValue({ message: 'Unauthorized' })
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: jest.fn().mockResolvedValue(mockResponse)
        });
      
      // Mock store dispatch for token refresh
      (store.dispatch as jest.Mock).mockResolvedValue({ unwrap: jest.fn().mockResolvedValue(true) });
      
      const result = await apiRequest<typeof mockResponse>(mockEndpoint, 'GET', undefined, mockToken, true);
      
      expect(store.dispatch).toHaveBeenCalled();
      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(result).toEqual(mockResponse);
    });
  });
  
  describe('ApiService class', () => {
    it('should load token from secure storage on initialization', async () => {
      // Create a new instance to trigger initialization
      const service = new ApiService();
      
      // Wait for async initialization
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN);
    });
    
    it('should set and clear token', () => {
      apiService.setToken('new-token');
      expect(apiService['token']).toBe('new-token');
      
      apiService.clearToken();
      expect(apiService['token']).toBeNull();
    });
    
    it('should make GET requests', async () => {
      await apiService.get(mockEndpoint);
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(mockEndpoint),
        expect.objectContaining({ method: 'GET' })
      );
    });
    
    it('should make POST requests', async () => {
      await apiService.post(mockEndpoint, mockData);
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(mockEndpoint),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(mockData)
        })
      );
    });
    
    it('should make PUT requests', async () => {
      await apiService.put(mockEndpoint, mockData);
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(mockEndpoint),
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(mockData)
        })
      );
    });
    
    it('should make DELETE requests', async () => {
      await apiService.delete(mockEndpoint);
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(mockEndpoint),
        expect.objectContaining({ method: 'DELETE' })
      );
    });
    
    it('should clear cache', async () => {
      await apiService.clearCache();
      
      expect(CacheService.clear).toHaveBeenCalled();
    });
    
    it('should invalidate cache for a resource', async () => {
      await apiService.invalidateCache('trips');
      
      expect(CacheService.invalidateByPattern).toHaveBeenCalledWith('trips');
    });
    
    it('should register notification token', async () => {
      const userId = 123;
      const token = 'expo-push-token';
      const deviceType = 'iOS';
      
      await apiService.registerNotificationToken(userId, token, deviceType);
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(`/api/users/${userId}/notification-token`),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining(token)
        })
      );
    });
  });
});