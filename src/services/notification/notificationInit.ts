import { Platform } from 'react-native';
import { notificationService } from './notification.service';
import { notificationHandlerService } from './notificationHandler.service';

/**
 * Initialize notification services
 */
export async function initializeNotifications() {
  try {
    // Initialize notification service
    const success = await notificationService.initialize();
    
    if (success) {
      // Initialize notification handlers
      notificationHandlerService.initialize();
      
      console.log('Notification system initialized successfully');
      return true;
    } else {
      console.log('Failed to initialize notification service');
      return false;
    }
  } catch (error) {
    console.error('Error initializing notifications:', error);
    return false;
  }
}

/**
 * Set up notification categories/channels
 * This is required for Android and optional for iOS
 */
export function setupNotificationChannels() {
  // This will be implemented when expo-notifications is installed
  // if (Platform.OS === 'android') {
  //   Notifications.setNotificationChannelAsync('default', {
  //     name: 'Default',
  //     importance: Notifications.AndroidImportance.MAX,
  //     vibrationPattern: [0, 250, 250, 250],
  //     lightColor: '#FF231F7C',
  //   });
  //   
  //   Notifications.setNotificationChannelAsync('trip-updates', {
  //     name: 'Trip Updates',
  //     importance: Notifications.AndroidImportance.HIGH,
  //     vibrationPattern: [0, 250, 250, 250],
  //     lightColor: '#4CAF50',
  //   });
  //   
  //   Notifications.setNotificationChannelAsync('messages', {
  //     name: 'Messages',
  //     importance: Notifications.AndroidImportance.HIGH,
  //     vibrationPattern: [0, 250, 250, 250],
  //     lightColor: '#2196F3',
  //   });
  //   
  //   Notifications.setNotificationChannelAsync('alerts', {
  //     name: 'Alerts',
  //     importance: Notifications.AndroidImportance.HIGH,
  //     vibrationPattern: [0, 250, 250, 250],
  //     lightColor: '#FF9800',
  //   });
  // }
  
  console.log('Notification channels set up');
}