import { Platform } from 'react-native';
import { store } from '../../state/store';
import { addNotification } from '../../state/slices/notificationSlice';
import { Notification, NotificationType } from '../../types/notification';
import { getDeepLinkFromNotificationData } from '../../utils/navigation/deepLinking';

/**
 * Service for handling notification events
 */
class NotificationHandlerService {
  /**
   * Initialize notification handlers
   */
  initialize() {
    // This will be implemented when expo-notifications is installed
    // Set up notification received handler
    // Notifications.addNotificationReceivedListener(this.onNotificationReceived);
    
    // Set up notification response handler (when user taps notification)
    // Notifications.addNotificationResponseReceivedListener(this.onNotificationResponseReceived);
    
    console.log('Notification handlers initialized');
  }

  /**
   * Handle received notification when app is in foreground
   */
  onNotificationReceived = (notification: any) => {
    try {
      console.log('Notification received in foreground:', notification);
      
      // Extract notification data
      const data = notification.request.content.data;
      
      // Create notification object
      const notificationObj: Notification = {
        id: data.id || Date.now(),
        userId: data.userId,
        title: notification.request.content.title,
        message: notification.request.content.body,
        type: data.type as NotificationType,
        isRead: false,
        createdAt: new Date().toISOString(),
        relatedEntityType: data.relatedEntityType,
        relatedEntityId: data.relatedEntityId,
      };
      
      // Add notification to Redux store
      store.dispatch(addNotification(notificationObj));
      
      // Process notification based on type
      this.processNotificationByType(notificationObj, data);
    } catch (error) {
      console.error('Error handling notification:', error);
    }
  };

  /**
   * Handle notification response (when user taps notification)
   */
  onNotificationResponseReceived = (response: any) => {
    try {
      console.log('Notification response received:', response);
      
      // Extract notification data
      const notification = response.notification;
      const data = notification.request.content.data;
      
      // Mark notification as read
      if (data.id) {
        // TODO: Dispatch action to mark notification as read
      }
      
      // Navigate based on notification type
      this.navigateBasedOnNotificationType(data);
    } catch (error) {
      console.error('Error handling notification response:', error);
    }
  };

  /**
   * Process notification based on type
   */
  processNotificationByType(notification: Notification, data: any) {
    switch (notification.type) {
      case NotificationType.TRIP_STATUS_CHANGE:
        // TODO: Update trip data in store
        break;
        
      case NotificationType.LOAD_STATUS_CHANGE:
        // TODO: Update load data in store
        break;
        
      case NotificationType.NEW_MESSAGE:
        // TODO: Update conversation in store
        break;
        
      case NotificationType.DELAY_ALERT:
        // TODO: Update trip/load with delay information
        break;
        
      case NotificationType.ETA_UPDATE:
        // TODO: Update ETA information
        break;
        
      case NotificationType.SYSTEM_NOTIFICATION:
        // System notifications don't require special handling
        break;
        
      default:
        console.log('Unknown notification type:', notification.type);
    }
  }

  /**
   * Navigate based on notification type
   */
  navigateBasedOnNotificationType(data: any) {
    // Get navigation reference that was set when the app initialized
    if (!this.navigationRef) {
      console.log('Navigation reference not set, cannot navigate');
      return;
    }
    
    // Get deep link configuration
    const deepLink = getDeepLinkFromNotificationData(data);
    
    if (deepLink) {
      console.log('Navigating to:', deepLink);
      // Use the navigation reference to navigate
      // this.navigationRef.navigate(deepLink.screen, deepLink.params);
    } else {
      console.log('No deep link defined for notification type:', data.type);
    }
  }
  
  // Navigation reference for deep linking
  private navigationRef: any = null;
  
  /**
   * Set up navigation reference for deep linking
   */
  setNavigationRef(navigationRef: any) {
    this.navigationRef = navigationRef;
    console.log('Navigation reference set for deep linking');
  }

  /**
   * Set up navigation reference for deep linking
   */
  setNavigationRef(navigationRef: any) {
    // Store navigation reference for use in deep linking
    // this.navigationRef = navigationRef;
  }
}

export const notificationHandlerService = new NotificationHandlerService();