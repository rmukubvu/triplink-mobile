import { ApiService } from '../../../src/services/api.service';
import MockServer from '../mockServer';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../../src/utils/storage/storageUtils';

// Mock dependencies
jest.mock('expo-secure-store');
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn().mockResolvedValue({ isConnected: true }),
  addEventListener: jest.fn().mockReturnValue({ remove: jest.fn() })
}));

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

describe('API Integration Tests', () => {
  let apiService: ApiService;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock SecureStore
    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
      if (key === STORAGE_KEYS.AUTH_TOKEN) return Promise.resolve('mock-auth-token');
      if (key === STORAGE_KEYS.REFRESH_TOKEN) return Promise.resolve('mock-refresh-token');
      return Promise.resolve(null);
    });
    
    // Initialize API service
    apiService = new ApiService();
  });
  
  describe('Authentication Flow', () => {
    it('should login successfully with valid credentials', async () => {
      const loginData = {
        email: 'carrier@example.com',
        password: 'password123'
      };
      
      const response = await apiService.post('/api/auth/login', loginData);
      
      expect(response).toHaveProperty('token', 'mock-auth-token');
      expect(response).toHaveProperty('user.email', 'carrier@example.com');
      expect(response).toHaveProperty('user.role', 'CARRIER');
    });
    
    it('should fail login with invalid credentials', async () => {
      const loginData = {
        email: 'carrier@example.com',
        password: 'wrong-password'
      };
      
      await expect(apiService.post('/api/auth/login', loginData)).rejects.toThrow();
    });
    
    it('should refresh token successfully', async () => {
      const response = await apiService.post('/api/auth/refresh', {
        refreshToken: 'mock-refresh-token'
      });
      
      expect(response).toHaveProperty('token', 'mock-new-token');
      expect(response).toHaveProperty('refreshToken', 'mock-new-refresh-token');
    });
  });
  
  describe('Trip Management', () => {
    it('should fetch user trips', async () => {
      const userId = 1;
      const trips = await apiService.get(`/api/users/${userId}/trips`);
      
      expect(Array.isArray(trips)).toBe(true);
      expect(trips.length).toBeGreaterThan(0);
      expect(trips[0]).toHaveProperty('id');
      expect(trips[0]).toHaveProperty('status');
    });
    
    it('should fetch trip details', async () => {
      const tripId = 101;
      const trip = await apiService.get(`/api/trips/${tripId}`);
      
      expect(trip).toHaveProperty('id', tripId);
      expect(trip).toHaveProperty('loads');
      expect(Array.isArray(trip.loads)).toBe(true);
    });
    
    it('should update trip status', async () => {
      const tripId = 101;
      const newStatus = 'COMPLETED';
      
      const response = await apiService.put(`/api/trips/${tripId}/status`, {
        status: newStatus
      });
      
      expect(response).toHaveProperty('id', tripId);
      expect(response).toHaveProperty('status', newStatus);
      expect(response).toHaveProperty('updated', true);
    });
  });
  
  describe('Load Management', () => {
    it('should fetch user loads', async () => {
      const userId = 1;
      const loads = await apiService.get(`/api/users/${userId}/loads`);
      
      expect(Array.isArray(loads)).toBe(true);
      expect(loads.length).toBeGreaterThan(0);
      expect(loads[0]).toHaveProperty('id');
      expect(loads[0]).toHaveProperty('status');
    });
    
    it('should fetch load details', async () => {
      const loadId = 201;
      const load = await apiService.get(`/api/loads/${loadId}`);
      
      expect(load).toHaveProperty('id', loadId);
      expect(load).toHaveProperty('bookingReference');
      expect(load).toHaveProperty('tripId');
    });
  });
  
  describe('Tracking', () => {
    it('should send location updates', async () => {
      const tripId = 101;
      const locationData = {
        latitude: 37.7749,
        longitude: -122.4194,
        altitude: 10,
        speed: 50,
        heading: 90,
        accuracy: 5,
        timestamp: new Date().toISOString()
      };
      
      const response = await apiService.post(`/api/trips/${tripId}/tracking/location`, locationData);
      
      expect(response).toHaveProperty('success', true);
      expect(response).toHaveProperty('tripId', tripId);
      expect(response).toHaveProperty('location');
    });
    
    it('should fetch current location', async () => {
      const tripId = 101;
      const location = await apiService.get(`/api/trips/${tripId}/tracking/current`);
      
      expect(location).toHaveProperty('tripId', tripId);
      expect(location).toHaveProperty('latitude');
      expect(location).toHaveProperty('longitude');
      expect(location).toHaveProperty('timestamp');
    });
    
    it('should fetch location history', async () => {
      const tripId = 101;
      const history = await apiService.get(`/api/trips/${tripId}/tracking/history`);
      
      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBeGreaterThan(0);
      expect(history[0]).toHaveProperty('tripId', tripId);
      expect(history[0]).toHaveProperty('latitude');
      expect(history[0]).toHaveProperty('longitude');
    });
    
    it('should fetch ETA information', async () => {
      const tripId = 101;
      const eta = await apiService.get(`/api/trips/${tripId}/tracking/eta`);
      
      expect(eta).toHaveProperty('tripId', tripId);
      expect(eta).toHaveProperty('estimatedArrival');
      expect(eta).toHaveProperty('remainingDistance');
      expect(eta).toHaveProperty('remainingTime');
    });
  });
  
  describe('Notifications', () => {
    it('should fetch user notifications', async () => {
      const userId = 1;
      const notifications = await apiService.get(`/api/users/${userId}/notifications`);
      
      expect(Array.isArray(notifications)).toBe(true);
      expect(notifications.length).toBeGreaterThan(0);
      expect(notifications[0]).toHaveProperty('id');
      expect(notifications[0]).toHaveProperty('title');
      expect(notifications[0]).toHaveProperty('message');
    });
    
    it('should mark notification as read', async () => {
      const notificationId = 301;
      const response = await apiService.put(`/api/notifications/${notificationId}/read`, {});
      
      expect(response).toHaveProperty('id', notificationId);
      expect(response).toHaveProperty('isRead', true);
    });
    
    it('should mark all notifications as read', async () => {
      const userId = 1;
      const response = await apiService.put(`/api/users/${userId}/notifications/read-all`, {});
      
      expect(response).toHaveProperty('success', true);
      expect(response).toHaveProperty('count');
    });
    
    it('should fetch notification preferences', async () => {
      const userId = 1;
      const preferences = await apiService.get(`/api/users/${userId}/notification-preferences`);
      
      expect(preferences).toHaveProperty('tripDeparture');
      expect(preferences).toHaveProperty('tripArrival');
      expect(preferences).toHaveProperty('pushEnabled');
    });
    
    it('should update notification preferences', async () => {
      const userId = 1;
      const newPreferences = {
        tripDeparture: false,
        pushEnabled: true
      };
      
      const response = await apiService.put(`/api/users/${userId}/notification-preferences`, newPreferences);
      
      expect(response).toHaveProperty('tripDeparture', false);
      expect(response).toHaveProperty('pushEnabled', true);
    });
  });
  
  describe('Messaging', () => {
    it('should fetch user conversations', async () => {
      const userId = 1;
      const conversations = await apiService.get(`/api/users/${userId}/conversations`);
      
      expect(Array.isArray(conversations)).toBe(true);
      expect(conversations.length).toBeGreaterThan(0);
      expect(conversations[0]).toHaveProperty('id');
      expect(conversations[0]).toHaveProperty('participants');
      expect(conversations[0]).toHaveProperty('lastMessage');
    });
    
    it('should fetch conversation messages', async () => {
      const conversationId = 401;
      const messages = await apiService.get(`/api/conversations/${conversationId}/messages`);
      
      expect(Array.isArray(messages)).toBe(true);
      expect(messages.length).toBeGreaterThan(0);
      expect(messages[0]).toHaveProperty('id');
      expect(messages[0]).toHaveProperty('content');
      expect(messages[0]).toHaveProperty('senderId');
    });
    
    it('should send a new message', async () => {
      const conversationId = 401;
      const messageData = {
        content: 'This is a test message'
      };
      
      const response = await apiService.post(`/api/conversations/${conversationId}/messages`, messageData);
      
      expect(response).toHaveProperty('id');
      expect(response).toHaveProperty('conversationId', conversationId);
      expect(response).toHaveProperty('content', 'This is a test message');
      expect(response).toHaveProperty('timestamp');
    });
  });
  
  describe('Error Handling', () => {
    it('should handle 404 errors', async () => {
      await expect(apiService.get('/api/non-existent-endpoint')).rejects.toThrow();
    });
    
    it('should handle unauthorized errors', async () => {
      // Clear the token to simulate unauthorized access
      apiService.clearToken();
      
      await expect(apiService.get('/api/users/1/trips')).rejects.toThrow();
    });
  });
});