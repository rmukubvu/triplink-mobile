import { ApiService } from '../api.service';
import { ENDPOINTS } from '../../constants/api';
import { storeData, getData, removeData, STORAGE_KEYS } from '../../utils/storage/storageUtils';
import * as SecureStore from 'expo-secure-store';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: 'CARRIER' | 'SHIPPER' | 'ADMIN';
  company?: string;
  phoneNumber?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
  refreshToken: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'CARRIER' | 'SHIPPER';
  company?: string;
  phoneNumber?: string;
}

export interface TokenResponse {
  token: string;
  refreshToken: string;
}

class AuthService {
  private apiService: ApiService;

  constructor() {
    this.apiService = new ApiService();
  }

  /**
   * Login with email and password
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      const response = await this.apiService.post<LoginResponse>(ENDPOINTS.LOGIN, credentials);
      
      // Store tokens and user data
      await this.storeAuthData(response);
      
      // Set token for API service
      this.apiService.setToken(response.token);
      
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Register a new user
   */
  async register(data: RegisterData): Promise<LoginResponse> {
    try {
      const response = await this.apiService.post<LoginResponse>(ENDPOINTS.REGISTER, data);
      
      // Store tokens and user data
      await this.storeAuthData(response);
      
      // Set token for API service
      this.apiService.setToken(response.token);
      
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshToken(): Promise<TokenResponse> {
    try {
      // Get refresh token from secure storage
      const refreshToken = await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
      
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }
      
      const response = await this.apiService.post<TokenResponse>(
        ENDPOINTS.REFRESH_TOKEN, 
        { refreshToken }
      );
      
      // Store new tokens
      await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, response.token);
      await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
      
      // Update API service token
      this.apiService.setToken(response.token);
      
      return response;
    } catch (error) {
      // If refresh fails, force logout
      await this.logout();
      throw error;
    }
  }

  /**
   * Logout user and clear all auth data
   */
  async logout(): Promise<void> {
    try {
      // Clear tokens from secure storage
      await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
      await SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
      
      // Clear user data from storage
      await removeData(STORAGE_KEYS.USER_DATA);
      
      // Clear token from API service
      this.apiService.clearToken();
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Check if user is logged in
   */
  async isLoggedIn(): Promise<boolean> {
    try {
      const token = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
      return !!token;
    } catch (error) {
      console.error('Error checking login status:', error);
      return false;
    }
  }

  /**
   * Get current user data
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      return await getData<User>(STORAGE_KEYS.USER_DATA);
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  /**
   * Get current auth token
   */
  async getToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  /**
   * Store authentication data securely
   */
  private async storeAuthData(data: LoginResponse): Promise<void> {
    try {
      // Store tokens in secure storage
      await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, data.token);
      await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
      
      // Store user data in AsyncStorage
      await storeData(STORAGE_KEYS.USER_DATA, data.user);
    } catch (error) {
      console.error('Error storing auth data:', error);
      throw error;
    }
  }
}

export default new AuthService();