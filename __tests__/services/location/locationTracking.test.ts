import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../../../src/utils/storage/storageUtils';
import { ApiService } from '../../../src/services/api.service';
import { LocationTrackingService } from '../../../src/services/location/locationTracking.service';

// Mock the dependencies
jest.mock('expo-location');
jest.mock('@react-native-async-storage/async-storage');
jest.mock('../../../src/services/api.service');

// Mock the NetInfo module
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn().mockResolvedValue({ isConnected: true }),
  addEventListener: jest.fn().mockReturnValue({ remove: jest.fn() })
}));

describe('LocationTrackingService', () => {
  let locationTrackingService: LocationTrackingService;
  let mockApiService: jest.Mocked<ApiService>;
  
  const mockLocation = {
    coords: {
      latitude: 37.7749,
      longitude: -122.4194,
      altitude: 0,
      accuracy: 5,
      altitudeAccuracy: 5,
      heading: 0,
      speed: 0
    },
    timestamp: 1625097600000
  };
  
  const mockTripId = 123;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock ApiService
    mockApiService = {
      post: jest.fn().mockResolvedValue({ success: true }),
      get: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
      setToken: jest.fn(),
      clearToken: jest.fn(),
      clearCache: jest.fn(),
      invalidateCache: jest.fn(),
      registerNotificationToken: jest.fn(),
      updateNotificationPreferences: jest.fn(),
      getNotificationPreferences: jest.fn()
    } as unknown as jest.Mocked<ApiService>;
    
    // Mock AsyncStorage
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key) => {
      if (key === STORAGE_KEYS.TRACKING_SETTINGS) {
        return Promise.resolve(JSON.stringify({
          trackingEnabled: true,
          trackingFrequency: 30,
          backgroundTrackingEnabled: true,
          accuracyLevel: 'balanced'
        }));
      }
      return Promise.resolve(null);
    });
    
    // Mock Location module
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Location.requestBackgroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue(mockLocation);
    (Location.startLocationUpdatesAsync as jest.Mock).mockResolvedValue(undefined);
    (Location.hasStartedLocationUpdatesAsync as jest.Mock).mockResolvedValue(false);
    
    // Initialize the service
    locationTrackingService = new LocationTrackingService(mockApiService);
  });
  
  describe('initialize', () => {
    it('should load tracking settings from storage', async () => {
      await locationTrackingService.initialize();
      
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(STORAGE_KEYS.TRACKING_SETTINGS);
      expect(locationTrackingService['trackingSettings']).toEqual({
        trackingEnabled: true,
        trackingFrequency: 30,
        backgroundTrackingEnabled: true,
        accuracyLevel: 'balanced'
      });
    });
    
    it('should use default settings if none are stored', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      
      await locationTrackingService.initialize();
      
      expect(locationTrackingService['trackingSettings']).toEqual({
        trackingEnabled: false,
        trackingFrequency: 60,
        backgroundTrackingEnabled: false,
        accuracyLevel: 'balanced'
      });
    });
  });
  
  describe('requestLocationPermissions', () => {
    it('should request foreground permissions', async () => {
      const result = await locationTrackingService.requestLocationPermissions('foreground');
      
      expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
      expect(result).toBe(true);
    });
    
    it('should request background permissions', async () => {
      const result = await locationTrackingService.requestLocationPermissions('background');
      
      expect(Location.requestBackgroundPermissionsAsync).toHaveBeenCalled();
      expect(result).toBe(true);
    });
    
    it('should return false when permissions are denied', async () => {
      (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
      
      const result = await locationTrackingService.requestLocationPermissions('foreground');
      
      expect(result).toBe(false);
    });
  });
  
  describe('startTracking', () => {
    it('should start tracking for a trip', async () => {
      await locationTrackingService.startTracking(mockTripId);
      
      expect(Location.getCurrentPositionAsync).toHaveBeenCalled();
      expect(mockApiService.post).toHaveBeenCalledWith(
        `/api/trips/${mockTripId}/tracking/location`,
        expect.objectContaining({
          latitude: mockLocation.coords.latitude,
          longitude: mockLocation.coords.longitude
        })
      );
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.TRACKING_SETTINGS,
        expect.any(String)
      );
    });
    
    it('should not start tracking if already tracking the same trip', async () => {
      // Set up the service to be already tracking
      locationTrackingService['isTracking'] = true;
      locationTrackingService['currentTripId'] = mockTripId;
      
      await locationTrackingService.startTracking(mockTripId);
      
      expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
      expect(mockApiService.post).not.toHaveBeenCalled();
    });
    
    it('should stop tracking previous trip if starting a new one', async () => {
      // Set up the service to be already tracking a different trip
      locationTrackingService['isTracking'] = true;
      locationTrackingService['currentTripId'] = 456;
      
      const stopTrackingSpy = jest.spyOn(locationTrackingService, 'stopTracking');
      
      await locationTrackingService.startTracking(mockTripId);
      
      expect(stopTrackingSpy).toHaveBeenCalled();
      expect(Location.getCurrentPositionAsync).toHaveBeenCalled();
      expect(mockApiService.post).toHaveBeenCalled();
    });
  });
  
  describe('stopTracking', () => {
    it('should stop tracking', async () => {
      // Set up the service to be tracking
      locationTrackingService['isTracking'] = true;
      locationTrackingService['currentTripId'] = mockTripId;
      locationTrackingService['locationSubscription'] = { remove: jest.fn() } as any;
      
      await locationTrackingService.stopTracking();
      
      expect(locationTrackingService['isTracking']).toBe(false);
      expect(locationTrackingService['currentTripId']).toBeNull();
      expect(locationTrackingService['locationSubscription']?.remove).toHaveBeenCalled();
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.TRACKING_SETTINGS,
        expect.any(String)
      );
    });
    
    it('should do nothing if not tracking', async () => {
      // Set up the service to not be tracking
      locationTrackingService['isTracking'] = false;
      locationTrackingService['currentTripId'] = null;
      
      await locationTrackingService.stopTracking();
      
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });
  });
  
  describe('updateTrackingSettings', () => {
    it('should update tracking settings', async () => {
      const newSettings = {
        trackingEnabled: false,
        trackingFrequency: 120,
        backgroundTrackingEnabled: false,
        accuracyLevel: 'high' as const
      };
      
      await locationTrackingService.updateTrackingSettings(newSettings);
      
      expect(locationTrackingService['trackingSettings']).toEqual(newSettings);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.TRACKING_SETTINGS,
        JSON.stringify(newSettings)
      );
    });
    
    it('should restart tracking if frequency changes while tracking', async () => {
      // Set up the service to be tracking
      locationTrackingService['isTracking'] = true;
      locationTrackingService['currentTripId'] = mockTripId;
      
      const stopTrackingSpy = jest.spyOn(locationTrackingService, 'stopTracking');
      const startTrackingSpy = jest.spyOn(locationTrackingService, 'startTracking');
      
      await locationTrackingService.updateTrackingSettings({
        trackingFrequency: 120
      });
      
      expect(stopTrackingSpy).toHaveBeenCalled();
      expect(startTrackingSpy).toHaveBeenCalledWith(mockTripId);
    });
  });
  
  describe('getCurrentLocation', () => {
    it('should get current location', async () => {
      const location = await locationTrackingService.getCurrentLocation();
      
      expect(Location.getCurrentPositionAsync).toHaveBeenCalled();
      expect(location).toEqual(mockLocation);
    });
    
    it('should return null if getting location fails', async () => {
      (Location.getCurrentPositionAsync as jest.Mock).mockRejectedValue(new Error('Test error'));
      
      const location = await locationTrackingService.getCurrentLocation();
      
      expect(location).toBeNull();
    });
  });
  
  describe('isTrackingActive', () => {
    it('should return true if tracking is active', () => {
      locationTrackingService['isTracking'] = true;
      
      expect(locationTrackingService.isTrackingActive()).toBe(true);
    });
    
    it('should return false if tracking is not active', () => {
      locationTrackingService['isTracking'] = false;
      
      expect(locationTrackingService.isTrackingActive()).toBe(false);
    });
  });
  
  describe('getCurrentTripId', () => {
    it('should return the current trip ID', () => {
      locationTrackingService['currentTripId'] = mockTripId;
      
      expect(locationTrackingService.getCurrentTripId()).toBe(mockTripId);
    });
    
    it('should return null if no trip is being tracked', () => {
      locationTrackingService['currentTripId'] = null;
      
      expect(locationTrackingService.getCurrentTripId()).toBeNull();
    });
  });
});