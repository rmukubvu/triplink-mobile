import { Notification, NotificationType } from '../../types/notification';

/**
 * Get deep link configuration for a notification
 * @param notification Notification object
 * @returns Deep link configuration object
 */
export const getDeepLinkForNotification = (notification: Notification): { screen: string; params?: any } | null => {
  switch (notification.type) {
    case NotificationType.TRIP_STATUS_CHANGE:
      return {
        screen: 'Trips',
        params: {
          screen: 'TripDetail',
          params: { tripId: notification.relatedEntityId },
        },
      };
      
    case NotificationType.LOAD_STATUS_CHANGE:
      return {
        screen: 'Tracking',
        params: {
          screen: 'ShipmentDetail',
          params: { shipmentId: notification.relatedEntityId },
        },
      };
      
    case NotificationType.NEW_MESSAGE:
      return {
        screen: 'Messages',
        params: {
          screen: 'Conversation',
          params: { conversationId: notification.relatedEntityId },
        },
      };
      
    case NotificationType.DELAY_ALERT:
    case NotificationType.ETA_UPDATE:
      if (notification.relatedEntityType === 'trip') {
        return {
          screen: 'Trips',
          params: {
            screen: 'TripDetail',
            params: { tripId: notification.relatedEntityId },
          },
        };
      } else {
        return {
          screen: 'Tracking',
          params: {
            screen: 'ShipmentDetail',
            params: { shipmentId: notification.relatedEntityId },
          },
        };
      }
      
    case NotificationType.SYSTEM_NOTIFICATION:
      // System notifications might have specific actions
      if (notification.relatedEntityType === 'settings') {
        return {
          screen: 'Profile',
          params: {
            screen: 'AppSettings',
          },
        };
      }
      return null;
      
    default:
      return null;
  }
};

/**
 * Get deep link configuration from notification data
 * @param data Notification data from push notification
 * @returns Deep link configuration object
 */
export const getDeepLinkFromNotificationData = (data: any): { screen: string; params?: any } | null => {
  // Extract notification type and related entity
  const type = data.type as NotificationType;
  const relatedEntityId = data.relatedEntityId || data.entityId;
  const relatedEntityType = data.relatedEntityType || data.entityType;
  
  // Create a notification-like object
  const notificationLike = {
    id: 0,
    userId: 0,
    title: '',
    message: '',
    type,
    isRead: false,
    createdAt: '',
    relatedEntityId,
    relatedEntityType,
  };
  
  return getDeepLinkForNotification(notificationLike as Notification);
};