import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks/useAppDispatch';
import { loadUser, refreshAuthToken, logoutUser } from '../../state/slices/authSlice';
import AuthService from './auth.service';
import SessionManager from './sessionManager';
import { AppState, AppStateStatus } from 'react-native';

interface AuthContextType {
  isInitializing: boolean;
  checkTokenExpiration: () => Promise<void>;
  updateLastActivity: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isInitializing: true,
  checkTokenExpiration: async () => {},
  updateLastActivity: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const [isInitializing, setIsInitializing] = useState(true);
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const isLoggedIn = await AuthService.isLoggedIn();
        
        if (isLoggedIn) {
          // Load user data from storage
          await dispatch(loadUser()).unwrap();
        }
      } catch (error) {
        console.error('Failed to initialize auth:', error);
      } finally {
        setIsInitializing(false);
      }
    };

    initializeAuth();
  }, [dispatch]);

  // Initialize session manager when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      SessionManager.initialize();
    } else {
      SessionManager.cleanup();
    }
    
    return () => {
      SessionManager.cleanup();
    };
  }, [isAuthenticated]);

  // Monitor app state changes
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isAuthenticated) {
        // Update last activity when app comes to foreground
        SessionManager.updateLastActivity();
      }
    };
    
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription.remove();
    };
  }, [isAuthenticated]);

  // Function to manually check token expiration
  const checkTokenExpiration = async () => {
    if (!isAuthenticated) return;
    
    try {
      await dispatch(refreshAuthToken()).unwrap();
    } catch (error) {
      console.error('Token refresh failed:', error);
      await dispatch(logoutUser());
    }
  };

  // Function to update last activity timestamp
  const updateLastActivity = () => {
    if (isAuthenticated) {
      SessionManager.updateLastActivity();
    }
  };

  const contextValue: AuthContextType = {
    isInitializing,
    checkTokenExpiration,
    updateLastActivity,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};