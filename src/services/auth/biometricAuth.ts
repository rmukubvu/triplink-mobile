import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../../utils/storage/storageUtils';

// Keys for storing biometric-related data
const BIOMETRIC_ENABLED_KEY = 'biometric_auth_enabled';
const BIOMETRIC_CREDENTIALS_KEY = 'biometric_credentials';

/**
 * Check if device supports biometric authentication
 */
export const isBiometricAvailable = async (): Promise<boolean> => {
  try {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return compatible && enrolled;
  } catch (error) {
    console.error('Error checking biometric availability:', error);
    return false;
  }
};

/**
 * Get available biometric authentication types
 */
export const getBiometricTypes = async (): Promise<string[]> => {
  try {
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const typeNames: string[] = [];
    
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      typeNames.push('fingerprint');
    }
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      typeNames.push('facial_recognition');
    }
    if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      typeNames.push('iris');
    }
    
    return typeNames;
  } catch (error) {
    console.error('Error getting biometric types:', error);
    return [];
  }
};

/**
 * Check if biometric authentication is enabled
 */
export const isBiometricEnabled = async (): Promise<boolean> => {
  try {
    const value = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
    return value === 'true';
  } catch (error) {
    console.error('Error checking if biometric is enabled:', error);
    return false;
  }
};

/**
 * Enable biometric authentication and store credentials
 */
export const enableBiometricAuth = async (email: string, password: string): Promise<boolean> => {
  try {
    // Check if biometric is available
    const available = await isBiometricAvailable();
    if (!available) {
      throw new Error('Biometric authentication is not available on this device');
    }
    
    // Encrypt credentials
    const credentials = JSON.stringify({ email, password });
    
    // Store credentials securely
    await SecureStore.setItemAsync(BIOMETRIC_CREDENTIALS_KEY, credentials);
    
    // Enable biometric authentication
    await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
    
    return true;
  } catch (error) {
    console.error('Error enabling biometric auth:', error);
    return false;
  }
};

/**
 * Disable biometric authentication
 */
export const disableBiometricAuth = async (): Promise<boolean> => {
  try {
    // Remove stored credentials
    await SecureStore.deleteItemAsync(BIOMETRIC_CREDENTIALS_KEY);
    
    // Disable biometric authentication
    await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'false');
    
    return true;
  } catch (error) {
    console.error('Error disabling biometric auth:', error);
    return false;
  }
};

/**
 * Authenticate with biometrics and get stored credentials
 */
export const authenticateWithBiometrics = async (): Promise<{ email: string; password: string } | null> => {
  try {
    // Check if biometric is enabled
    const enabled = await isBiometricEnabled();
    if (!enabled) {
      return null;
    }
    
    // Prompt for biometric authentication
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Authenticate to login',
      fallbackLabel: 'Use password',
      disableDeviceFallback: false,
    });
    
    if (result.success) {
      // Get stored credentials
      const credentialsString = await SecureStore.getItemAsync(BIOMETRIC_CREDENTIALS_KEY);
      if (credentialsString) {
        return JSON.parse(credentialsString);
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error authenticating with biometrics:', error);
    return null;
  }
};