// API Constants
export const API_BASE_URL = 'http://localhost:8080/api';

// API Endpoints
export const ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  REFRESH_TOKEN: '/auth/refresh',
  
  // Trips
  TRIPS: '/trips',
  TRIP_DETAIL: (id: number) => `/trips/${id}`,
  TRIP_STATUS: (id: number) => `/trips/${id}/status`,
  
  // Tracking
  TRACKING_LOCATION: (tripId: number) => `/trips/${tripId}/tracking/location`,
  TRACKING_LOCATION_BATCH: (tripId: number) => `/trips/${tripId}/tracking/location/batch`,
  TRACKING_CURRENT: (tripId: number) => `/trips/${tripId}/tracking/current`,
  TRACKING_HISTORY: (tripId: number) => `/trips/${tripId}/tracking/history`,
  TRACKING_ETA: (tripId: number) => `/trips/${tripId}/tracking/eta`,
  
  // Shipments
  SHIPMENTS: '/shipments',
  SHIPMENT_DETAIL: (id: number) => `/shipments/${id}`,
  SHIPMENT_TRACKING: (id: number) => `/shipments/${id}/tracking`,
  SHIPMENT_STATUS_HISTORY: (id: number) => `/shipments/${id}/status-history`,
  
  // Notifications
  NOTIFICATIONS: '/notifications',
  NOTIFICATION_READ: (id: number) => `/notifications/${id}/read`,
  
  // Messages
  CONVERSATIONS: '/conversations',
  CONVERSATION_MESSAGES: (id: number) => `/conversations/${id}/messages`,
};