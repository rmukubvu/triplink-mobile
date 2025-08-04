import NetInfo from '@react-native-community/netinfo';
import { MessagingService } from './messaging.service';

/**
 * Initialize network listener for messaging
 * This will process offline messages when the app comes back online
 */
export const initializeMessagingNetworkListener = (): void => {
  // Subscribe to network state changes
  const unsubscribe = NetInfo.addEventListener(state => {
    // If we're back online, process offline messages
    if (state.isConnected) {
      const messagingService = MessagingService.getInstance();
      messagingService.processOfflineMessages();
    }
  });
  
  // Return unsubscribe function for cleanup
  return unsubscribe;
};