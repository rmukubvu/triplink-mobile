import { NavigatorScreenParams } from '@react-navigation/native';

// Auth Stack
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

// Dashboard Stack
export type DashboardStackParamList = {
  DashboardMain: undefined;
  Notifications: undefined;
};

// Trips Stack
export type TripsStackParamList = {
  TripsMain: undefined;
  TripDetail: { tripId: number };
  AddTrip: undefined;
};

// Tracking Stack
export type TrackingStackParamList = {
  TrackingMain: undefined;
  TrackingDetail: { trackingId: number };
  ShipmentList: undefined;
  ShipmentDetail: { shipmentId: number };
};

// Messages Stack
export type MessagesStackParamList = {
  MessagesMain: undefined;
  Conversation: { conversationId: number; title?: string };
  NewMessage: undefined;
};

// Profile Stack
export type ProfileStackParamList = {
  ProfileMain: undefined;
  BiometricSettings: undefined;
  AccountSettings: undefined;
  NotificationSettings: undefined;
  Notifications: undefined;
  PrivacySettings: undefined;
  SyncSettings: undefined;
  DataManagement: undefined;
  PerformanceMonitor: undefined;
  AppSettings: undefined;
};

// Main Tab Navigator
export type MainTabParamList = {
  Dashboard: NavigatorScreenParams<DashboardStackParamList>;
  Trips: NavigatorScreenParams<TripsStackParamList>;
  Tracking: NavigatorScreenParams<TrackingStackParamList>;
  Messages: NavigatorScreenParams<MessagesStackParamList>;
  Profile: NavigatorScreenParams<ProfileStackParamList>;
};

// Root Navigator
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
  ShipmentDetail: { shipmentId: number };
  Settings: undefined;
  Notifications: undefined;
};

// Navigation Types
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}