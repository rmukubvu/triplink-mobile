import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../../state/store';
import { ApiService } from '../api.service';
// Import will be available once expo-notifications is installed
// import * as Notifications from 'expo-notifications';

// Constants
const NOTIFICATION_TOKEN_KEY = 'triplink_notification_token';

/**
 * Service for handling push notifications
 */
class NotificationService {
  /**
   * Initialize notification service
   */
  async initialize() {
    try {
      if (!Device.isDevice) {
        console.log('Push notifications are not available in the simulator');
        return false;
      }

      // Check if we already have permission
      const { status: existingStatus } = await this.getPermissions();

      let finalStatus = existingStatus;

      // If we don't have permission, ask for it
      if (existingStatus !== 'granted') {
        const { status } = await this.requestPermissions();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return false;
      }

      // Get the token
      const token = await this.getExpoPushToken();
      
      // Save the token locally
      await this.saveTokenToStorage(token);
      
      // Register the token with our backend
      await this.registerTokenWithBackend(token);

      // Configure notification handlers
      this.configureNotificationHandlers();

      return true;
    } catch (error) {
      console.error('Error initializing notification service:', error);
      return false;
    }
  }

  /**
   * Get notification permissions
   */
  async getPermissions() {
    // This will be implemented when expo-notifications is installed
    // return await Notifications.getPermissionsAsync();
    return { status: 'granted' }; // Mock response
  }

  /**
   * Request notification permissions
   */
  async requestPermissions() {
    // This will be implemented when expo-notifications is installed
    // return await Notifications.requestPermissionsAsync({
    //   ios: {
    //     allowAlert: true,
    //     allowBadge: true,
    //     allowSound: true,
    //     allowAnnouncements: true,
    //   },
    // });
    return { status: 'granted' }; // Mock response
  }

  /**
   * Get Expo push token
   */
  async getExpoPushToken() {
    // This will be implemented when expo-notifications is installed
    // const token = (await Notifications.getExpoPushTokenAsync({
    //   projectId: Constants.expoConfig?.extra?.eas?.projectId,
    // })).data;
    // return token;
    return 'EXPO-PUSH-TOKEN-MOCK'; // Mock token
  }

  /**
   * Save token to local storage
   */
  async saveTokenToStorage(token: string) {
    try {
      await AsyncStorage.setItem(NOTIFICATION_TOKEN_KEY, token);
    } catch (error) {
      console.error('Error saving notification token:', error);
    }
  }

  /**
   * Get token from local storage
   */
  async getTokenFromStorage() {
    try {
      return await AsyncStorage.getItem(NOTIFICATION_TOKEN_KEY);
    } catch (error) {
      console.error('Error getting notification token:', error);
      return null;
    }
  }

  /**
   * Register token with backend
   */
  async registerTokenWithBackend(token: string) {
    try {
      // Get the current user ID from Redux store
      const state = store.getState();
      const userId = state.auth.user?.id;
      
      if (!userId) {
        console.log('User not logged in, skipping token registration');
        return;
      }
      
      // Create API service instance
      const apiService = new ApiService();
      
      // Register token with backend
      const response = await apiService.registerNotificationToken(
        userId,
        token,
        Platform.OS
      );
      
      console.log('Token registered with backend:', response);
    } catch (error) {
      console.error('Error registering token with backend:', error);
    }
  }

  /**
   * Configure notification handlers
   */
  configureNotificationHandlers() {
    // This will be implemented when expo-notifications is installed
    // Set notification handler for when app is in foreground
    // Notifications.setNotificationHandler({
    //   handleNotification: async () => ({
    //     shouldShowAlert: true,
    //     shouldPlaySound: true,
    //     shouldSetBadge: true,
    //   }),
    // });
    
    console.log('Notification handlers configured');
  }

  /**
   * Handle received notification
   */
  handleNotificationReceived(notification: any) {
    // Process the notification data
    const data = notification.request.content.data;
    console.log('Notification received:', data);
    
    // TODO: Update app state based on notification type
    // Example:
    // if (data.type === 'TRIP_STATUS_CHANGE') {
    //   store.dispatch(tripActions.refreshTrip(data.tripId));
    // }
  }

  /**
   * Handle notification response (when user taps notification)
   */
  handleNotificationResponse(response: any) {
    const data = response.notification.request.content.data;
    console.log('Notification response:', data);
    
    // TODO: Navigate to appropriate screen based on notification type
    // Example:
    // if (data.type === 'TRIP_STATUS_CHANGE' && data.tripId) {
    //   // Navigate to trip detail screen
    //   navigation.navigate('TripDetail', { tripId: data.tripId });
    // }
  }
}

export const notificationService = new NotificationService();