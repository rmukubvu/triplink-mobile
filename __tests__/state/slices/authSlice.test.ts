import { configureStore } from '@reduxjs/toolkit';
import authReducer, {
  loginUser,
  logoutUser,
  refreshAuthToken,
  setUser,
  initialState
} from '../../../src/state/slices/authSlice';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../../src/utils/storage/storageUtils';

// Mock dependencies
jest.mock('expo-secure-store');

describe('Auth Slice', () => {
  let store: ReturnType<typeof configureStore>;
  
  const mockUser = {
    id: 1,
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: 'CARRIER',
    company: 'Test Company'
  };
  
  const mockAuthResponse = {
    user: mockUser,
    token: 'mock-token',
    refreshToken: 'mock-refresh-token'
  };
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create a fresh store for each test
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
    
    // Mock SecureStore
    (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);
    (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
      if (key === STORAGE_KEYS.AUTH_TOKEN) return Promise.resolve('mock-token');
      if (key === STORAGE_KEYS.REFRESH_TOKEN) return Promise.resolve('mock-refresh-token');
      return Promise.resolve(null);
    });
    (SecureStore.deleteItemAsync as jest.Mock).mockResolvedValue(undefined);
  });
  
  describe('initial state', () => {
    it('should have the correct initial state', () => {
      expect(store.getState().auth).toEqual(initialState);
    });
  });
  
  describe('setUser action', () => {
    it('should set the user', () => {
      store.dispatch(setUser(mockUser));
      
      expect(store.getState().auth.user).toEqual(mockUser);
    });
  });
  
  describe('loginUser thunk', () => {
    it('should handle successful login', async () => {
      // Mock fetch
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValueOnce(mockAuthResponse)
      });
      
      await store.dispatch(loginUser({
        email: 'test@example.com',
        password: 'password123'
      }));
      
      // Check state
      expect(store.getState().auth.user).toEqual(mockUser);
      expect(store.getState().auth.isAuthenticated).toBe(true);
      expect(store.getState().auth.isLoading).toBe(false);
      expect(store.getState().auth.error).toBeNull();
      
      // Check secure storage
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN, 'mock-token');
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.REFRESH_TOKEN, 'mock-refresh-token');
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.USER_DATA, JSON.stringify(mockUser));
    });
    
    it('should handle login failure', async () => {
      // Mock fetch
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: jest.fn().mockResolvedValueOnce({
          message: 'Invalid credentials'
        })
      });
      
      try {
        await store.dispatch(loginUser({
          email: 'test@example.com',
          password: 'wrong-password'
        }));
      } catch (error) {
        // Expected to throw
      }
      
      // Check state
      expect(store.getState().auth.user).toBeNull();
      expect(store.getState().auth.isAuthenticated).toBe(false);
      expect(store.getState().auth.isLoading).toBe(false);
      expect(store.getState().auth.error).toBe('Invalid credentials');
      
      // Check secure storage
      expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    });
    
    it('should handle network error', async () => {
      // Mock fetch
      global.fetch = jest.fn().mockRejectedValueOnce(new Error('Network error'));
      
      try {
        await store.dispatch(loginUser({
          email: 'test@example.com',
          password: 'password123'
        }));
      } catch (error) {
        // Expected to throw
      }
      
      // Check state
      expect(store.getState().auth.user).toBeNull();
      expect(store.getState().auth.isAuthenticated).toBe(false);
      expect(store.getState().auth.isLoading).toBe(false);
      expect(store.getState().auth.error).toBe('Network error');
    });
  });
  
  describe('logoutUser thunk', () => {
    it('should clear auth state and storage', async () => {
      // Set initial authenticated state
      store.dispatch(setUser(mockUser));
      
      await store.dispatch(logoutUser());
      
      // Check state
      expect(store.getState().auth.user).toBeNull();
      expect(store.getState().auth.isAuthenticated).toBe(false);
      
      // Check secure storage
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN);
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.REFRESH_TOKEN);
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.USER_DATA);
    });
  });
  
  describe('refreshAuthToken thunk', () => {
    it('should refresh the auth token successfully', async () => {
      // Mock fetch
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValueOnce({
          token: 'new-token',
          refreshToken: 'new-refresh-token'
        })
      });
      
      await store.dispatch(refreshAuthToken());
      
      // Check secure storage
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.REFRESH_TOKEN);
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN, 'new-token');
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(STORAGE_KEYS.REFRESH_TOKEN, 'new-refresh-token');
    });
    
    it('should handle refresh token failure', async () => {
      // Mock fetch
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: jest.fn().mockResolvedValueOnce({
          message: 'Invalid refresh token'
        })
      });
      
      try {
        await store.dispatch(refreshAuthToken());
      } catch (error) {
        // Expected to throw
      }
      
      // Check state
      expect(store.getState().auth.error).toBe('Invalid refresh token');
    });
    
    it('should handle missing refresh token', async () => {
      // Mock missing refresh token
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
      
      try {
        await store.dispatch(refreshAuthToken());
      } catch (error) {
        // Expected to throw
      }
      
      // Check state
      expect(store.getState().auth.error).toBe('No refresh token available');
    });
  });
});