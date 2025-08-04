// User types
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: 'CARRIER' | 'SHIPPER' | 'ADMIN';
  company?: string;
  phoneNumber?: string;
  profileImage?: string;
}

// Trip types
export interface Trip {
  id: number;
  status: string;
  originCity: string;
  originState: string;
  destinationCity: string;
  destinationState: string;
  departureDate: string;
  estimatedArrival: string;
  currentLatitude?: number;
  currentLongitude?: number;
  lastLocationUpdate?: string;
  trackingEnabled: boolean;
  loads: Load[];
}

// Load types
export interface Load {
  id: number;
  bookingReference: string;
  status: string;
  shipperId: number;
  pickupAddress: string;
  deliveryAddress: string;
  description: string;
}

// Notification types
export interface Notification {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: string;
  relatedId?: number;
  isRead: boolean;
  createdAt: string;
}

// Message types
export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  receiverId: number;
  content: string;
  timestamp: string;
  isRead: boolean;
  relatedEntityType?: string;
  relatedEntityId?: number;
}

export interface Conversation {
  id: number;
  participants: User[];
  lastMessage: Message;
  unreadCount: number;
}

// Tracking types
export interface TrackingUpdate {
  tripId: number;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  timestamp: string;
  source: 'GPS' | 'NETWORK' | 'MANUAL' | 'ESTIMATED';
  batteryLevel?: number;
  isOffline: boolean;
}

// App settings
export interface AppSettings {
  trackingEnabled: boolean;
  trackingFrequency: number; // seconds
  backgroundTrackingEnabled: boolean;
  dataSavingMode: boolean;
  offlineMode: boolean;
  biometricAuthEnabled: boolean;
  darkMode: boolean | 'system';
  language: string;
}