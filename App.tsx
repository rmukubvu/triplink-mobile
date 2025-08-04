import React, { useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { store } from './src/state/store';
import { RootStackParamList } from './src/navigation/types';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { MainNavigator } from './src/navigation/MainNavigator';
import { useAppSelector } from './src/state/hooks/useAppSelector';
import { initializeMessagingNetworkListener } from './src/services/messaging/messagingNetworkListener';
import { initializeNotifications, setupNotificationChannels } from './src/services/notification/notificationInit';
import { notificationHandlerService } from './src/services/notification/notificationHandler.service';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Main app component with navigation based on auth state
const AppNavigator = () => {
  // Get authentication state from Redux store
  const { token } = useAppSelector(state => state.auth);
  const isAuthenticated = !!token;
  
  // Create a ref for the navigation container
  const navigationRef = useRef(null);
  
  // Initialize network listeners and notifications
  useEffect(() => {
    // Initialize messaging network listener
    const unsubscribeMessaging = initializeMessagingNetworkListener();
    
    // Set up notification channels (for Android)
    setupNotificationChannels();
    
    // Initialize notifications
    initializeNotifications().then(success => {
      if (success) {
        console.log('Notifications initialized successfully');
      } else {
        console.warn('Failed to initialize notifications');
      }
    });
    
    // Set navigation ref for deep linking
    if (navigationRef.current) {
      notificationHandlerService.setNavigationRef(navigationRef.current);
    }
    
    // Cleanup on unmount
    return () => {
      unsubscribeMessaging();
    };
  }, []);

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar style="auto" />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="Main" component={MainNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

// Root component with providers
export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <AppNavigator />
      </SafeAreaProvider>
    </Provider>
  );
}