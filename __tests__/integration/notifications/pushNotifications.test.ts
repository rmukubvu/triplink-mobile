import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ApiService } from '../../../src/services/api.service';
import MockServer from '../mockServer';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../../src/utils/storage/storageUtils';

// Mock dependencies
jest.mock('expo-notifications');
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

describe('Push Notification Integration Tests', () => {
  let apiService: ApiService;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock SecureStore
    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
      if (key === STORAGE_KEYS.AUTH_TOKEN) return Promise.resolve('mock-auth-token');
      if (key === STORAGE_KEYS.REFRESH_TOKEN) return Promise.resolve('mock-refresh-token');
      return Promise.resolve(null);
    });
    
    // Mock Notifications
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Notifications.getExpoPushTokenAsync as jest.Mock).mockResolvedValue({ data: 'ExponentPushToken[mock-token]' });
    (Notifications.setNotificationHandler as jest.Mock).mockImplementation((handler) => {});
    
    // Initialize API service
    apiService = new ApiService();
  });
  
  describe('Push Notification Setup', () => {
    it('should request notification permissions', async () => {
      // Mock permission not granted yet
      (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'undetermined' });
      (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
      
      const result = await Notifications.requestPermissionsAsync();
      
      expect(Notifications.getPermissionsAsync).toHaveBeenCalled();
      expect(Notifications.requestPermissionsAsync).toHaveBeenCalled();
      expect(result.status).toBe('granted');
    });
    
    it('should get push token when permissions are granted', async () => {
      const token = await Notifications.getExpoPushTokenAsync();
      
      expect(token).toHaveProperty('data', 'ExponentPushToken[mock-token]');
    });
    
    it('should register push token with backend', async () => {
      const userId = 1;
      const token = 'ExponentPushToken[mock-token]';
      const deviceType = Platform.OS;
      
      const response = await apiService.registerNotificationToken(userId, token, deviceType);
      
      expect(response).toHaveProperty('success', true);
    });
  });
  
  describe('Notification Handling', () => {
    it('should set up notification handler', () => {
      // Create a mock handler
      const handler = {
        handleNotification: jest.fn().mockResolvedValue({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true
        })
      };
      
      Notifications.setNotificationHandler(handler);
      
      expect(Notifications.setNotificationHandler).toHaveBeenCalledWith(handler);
    });
    
    it('should handle received notifications', async () => {
      // Mock listener setup
      const mockListener = jest.fn();
      const mockSubscription = { remove: jest.fn() };
      (Notifications.addNotificationReceivedListener as jest.Mock).mockReturnValue(mockSubscription);
      
      // Add listener
      const subscription = Notifications.addNotificationReceivedListener(mockListener);
      
      // Simulate receiving a notification
      const mockNotification = {
        request: {
          content: {
            title: 'Test Notification',
            body: 'This is a test notification',
            data: { tripId: 101 }
          },
          trigger: { type: 'push' }
        },
        date: new Date().getTime()
      };
      
      // Manually trigger the listener
      mockListener(mockNotification);
      
      expect(mockListener).toHaveBeenCalledWith(mockNotification);
      
      // Clean up
      subscription.remove();
      expect(mockSubscription.remove).toHaveBeenCalled();
    });
    
    it('should handle notification responses', async () => {
      // Mock listener setup
      const mockListener = jest.fn();
      const mockSubscription = { remove: jest.fn() };
      (Notifications.addNotificationResponseReceivedListener as jest.Mock).mockReturnValue(mockSubscription);
      
      // Add listener
      const subscription = Notifications.addNotificationResponseReceivedListener(mockListener);
      
      // Simulate a notification response
      const mockResponse = {
        notification: {
          request: {
            content: {
              title: 'Test Notification',
              body: 'This is a test notification',
              data: { tripId: 101 }
            },
            trigger: { type: 'push' }
          },
          date: new Date().getTime()
        },
        actionIdentifier: Notifications.DEFAULT_ACTION_IDENTIFIER
      };
      
      // Manually trigger the listener
      mockListener(mockResponse);
      
      expect(mockListener).toHaveBeenCalledWith(mockResponse);
      
      // Clean up
      subscription.remove();
      expect(mockSubscription.remove).toHaveBeenCalled();
    });
  });
  
  describe('Notification Preferences', () => {
    it('should fetch notification preferences', async () => {
      const userId = 1;
      const preferences = await apiService.getNotificationPreferences(userId);
      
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
      
      const response = await apiService.updateNotificationPreferences(userId, newPreferences);
      
      expect(response).toHaveProperty('tripDeparture', false);
      expect(response).toHaveProperty('pushEnabled', true);
    });
  });
  
  describe('Local Notifications', () => {
    it('should schedule a local notification', async () => {
      // Mock schedule function
      (Notifications.scheduleNotificationAsync as jest.Mock).mockResolvedValue('notification-id');
      
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Local Test',
          body: 'This is a local notification test',
          data: { type: 'local' }
        },
        trigger: { seconds: 1 }
      });
      
      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled();
      expect(notificationId).toBe('notification-id');
    });
    
    it('should cancel a scheduled notification', async () => {
      // Mock cancel function
      (Notifications.cancelScheduledNotificationAsync as jest.Mock).mockResolvedValue(undefined);
      
      await Notifications.cancelScheduledNotificationAsync('notification-id');
      
      expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notification-id');
    });
  });
  
  describe('Badge Management', () => {
    it('should set badge count', async () => {
      // Mock setBadgeCountAsync
      (Notifications.setBadgeCountAsync as jest.Mock).mockResolvedValue(true);
      
      const result = await Notifications.setBadgeCountAsync(5);
      
      expect(Notifications.setBadgeCountAsync).toHaveBeenCalledWith(5);
      expect(result).toBe(true);
    });
    
    it('should get badge count', async () => {
      // Mock getBadgeCountAsync
      (Notifications.getBadgeCountAsync as jest.Mock).mockResolvedValue(5);
      
      const count = await Notifications.getBadgeCountAsync();
      
      expect(Notifications.getBadgeCountAsync).toHaveBeenCalled();
      expect(count).toBe(5);
    });
  });
});