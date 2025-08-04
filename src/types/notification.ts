/**
 * Notification types for the TripLink Mobile App
 */

/**
 * Notification type enum
 */
export enum NotificationType {
  TRIP_STATUS_CHANGE = 'TRIP_STATUS_CHANGE',
  LOAD_STATUS_CHANGE = 'LOAD_STATUS_CHANGE',
  NEW_MESSAGE = 'NEW_MESSAGE',
  DELAY_ALERT = 'DELAY_ALERT',
  ETA_UPDATE = 'ETA_UPDATE',
  SYSTEM_NOTIFICATION = 'SYSTEM_NOTIFICATION',
}

/**
 * Base notification interface
 */
export interface Notification {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
}

/**
 * Trip status notification
 */
export interface TripStatusNotification extends Notification {
  type: NotificationType.TRIP_STATUS_CHANGE;
  tripId: number;
  newStatus: string;
  previousStatus?: string;
}

/**
 * Load status notification
 */
export interface LoadStatusNotification extends Notification {
  type: NotificationType.LOAD_STATUS_CHANGE;
  loadId: number;
  newStatus: string;
  previousStatus?: string;
}

/**
 * Message notification
 */
export interface MessageNotification extends Notification {
  type: NotificationType.NEW_MESSAGE;
  conversationId: number;
  senderId: number;
  senderName: string;
  messagePreview: string;
}

/**
 * Delay notification
 */
export interface DelayNotification extends Notification {
  type: NotificationType.DELAY_ALERT;
  tripId: number;
  loadId?: number;
  delayMinutes: number;
  reason?: string;
}

/**
 * ETA update notification
 */
export interface ETAUpdateNotification extends Notification {
  type: NotificationType.ETA_UPDATE;
  tripId: number;
  loadId?: number;
  newETA: string;
  previousETA?: string;
}

/**
 * System notification
 */
export interface SystemNotification extends Notification {
  type: NotificationType.SYSTEM_NOTIFICATION;
  severity: 'info' | 'warning' | 'error';
  actionRequired: boolean;
}

/**
 * Notification preferences
 */
export interface NotificationPreferences {
  tripStatusUpdates: boolean;
  loadStatusUpdates: boolean;
  newMessages: boolean;
  delayAlerts: boolean;
  etaUpdates: boolean;
  systemNotifications: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
}

/**
 * Default notification preferences
 */
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  tripStatusUpdates: true,
  loadStatusUpdates: true,
  newMessages: true,
  delayAlerts: true,
  etaUpdates: true,
  systemNotifications: true,
  pushEnabled: true,
  emailEnabled: true,
};