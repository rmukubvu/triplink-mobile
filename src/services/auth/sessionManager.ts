import { store } from '../../state/store';
import { refreshAuthToken, logoutUser } from '../../state/slices/authSlice';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../utils/storage/storageUtils';
import { Alert } from 'react-native';

// Token expiration buffer (5 minutes)
const TOKEN_EXPIRATION_BUFFER = 5 * 60 * 1000;

// Session timeout (30 minutes of inactivity)
const SESSION_TIMEOUT = 30 * 60 * 1000;

// Last activity timestamp key
const LAST_ACTIVITY_KEY = 'last_activity_timestamp';

class SessionManager {
  private refreshTokenInterval: NodeJS.Timeout | null = null;
  private sessionCheckInterval: NodeJS.Timeout | null = null;

  /**
   * Initialize session management
   */
  initialize(): void {
    // Start token refresh interval
    this.startTokenRefreshInterval();
    
    // Start session check interval
    this.startSessionCheckInterval();
    
    // Update last activity timestamp
    this.updateLastActivity();
  }

  /**
   * Clean up intervals
   */
  cleanup(): void {
    if (this.refreshTokenInterval) {
      clearInterval(this.refreshTokenInterval);
      this.refreshTokenInterval = null;
    }
    
    if (this.sessionCheckInterval) {
      clearInterval(this.sessionCheckInterval);
      this.sessionCheckInterval = null;
    }
  }

  /**
   * Update last activity timestamp
   */
  updateLastActivity(): void {
    const timestamp = Date.now().toString();
    SecureStore.setItemAsync(LAST_ACTIVITY_KEY, timestamp)
      .catch(error => console.error('Error updating last activity:', error));
  }

  /**
   * Start token refresh interval
   */
  private startTokenRefreshInterval(): void {
    // Check token expiration every minute
    this.refreshTokenInterval = setInterval(async () => {
      const state = store.getState();
      const { isAuthenticated, tokenExpiration } = state.auth;
      
      if (!isAuthenticated || !tokenExpiration) return;
      
      const now = Date.now();
      const timeUntilExpiration = tokenExpiration - now;
      
      // If token expires in less than buffer time, refresh it
      if (timeUntilExpiration < TOKEN_EXPIRATION_BUFFER && timeUntilExpiration > 0) {
        try {
          await store.dispatch(refreshAuthToken()).unwrap();
        } catch (error) {
          console.error('Token refresh failed:', error);
          await store.dispatch(logoutUser());
          Alert.alert(
            'Session Expired',
            'Your session has expired. Please log in again.'
          );
        }
      }
      
      // If token is already expired, logout
      if (timeUntilExpiration <= 0) {
        await store.dispatch(logoutUser());
        Alert.alert(
          'Session Expired',
          'Your session has expired. Please log in again.'
        );
      }
    }, 60 * 1000); // Check every minute
  }

  /**
   * Start session check interval
   */
  private startSessionCheckInterval(): void {
    // Check session timeout every minute
    this.sessionCheckInterval = setInterval(async () => {
      const state = store.getState();
      const { isAuthenticated } = state.auth;
      
      if (!isAuthenticated) return;
      
      try {
        const lastActivityStr = await SecureStore.getItemAsync(LAST_ACTIVITY_KEY);
        
        if (!lastActivityStr) {
          this.updateLastActivity();
          return;
        }
        
        const lastActivity = parseInt(lastActivityStr, 10);
        const now = Date.now();
        const timeSinceLastActivity = now - lastActivity;
        
        // If inactive for longer than session timeout, logout
        if (timeSinceLastActivity > SESSION_TIMEOUT) {
          await store.dispatch(logoutUser());
          Alert.alert(
            'Session Timeout',
            'Your session has timed out due to inactivity. Please log in again.'
          );
        }
      } catch (error) {
        console.error('Error checking session timeout:', error);
      }
    }, 60 * 1000); // Check every minute
  }
}

export default new SessionManager();