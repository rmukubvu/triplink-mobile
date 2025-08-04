import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import {
  isBiometricAvailable,
  getBiometricTypes,
  isBiometricEnabled,
  enableBiometricAuth,
  disableBiometricAuth,
  authenticateWithBiometrics
} from '../../../src/services/auth/biometricAuth';

// Mock the expo modules
jest.mock('expo-local-authentication');
jest.mock('expo-secure-store');

describe('Biometric Authentication Service', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('isBiometricAvailable', () => {
    it('should return true when device supports biometrics and is enrolled', async () => {
      // Mock the LocalAuthentication methods
      (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(true);
      (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);

      const result = await isBiometricAvailable();
      
      expect(LocalAuthentication.hasHardwareAsync).toHaveBeenCalled();
      expect(LocalAuthentication.isEnrolledAsync).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return false when device does not support biometrics', async () => {
      // Mock the LocalAuthentication methods
      (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(false);
      (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);

      const result = await isBiometricAvailable();
      
      expect(result).toBe(false);
    });

    it('should return false when biometrics are not enrolled', async () => {
      // Mock the LocalAuthentication methods
      (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(true);
      (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(false);

      const result = await isBiometricAvailable();
      
      expect(result).toBe(false);
    });

    it('should return false when an error occurs', async () => {
      // Mock the LocalAuthentication methods to throw an error
      (LocalAuthentication.hasHardwareAsync as jest.Mock).mockRejectedValue(new Error('Test error'));

      const result = await isBiometricAvailable();
      
      expect(result).toBe(false);
    });
  });

  describe('getBiometricTypes', () => {
    it('should return all available biometric types', async () => {
      // Mock the LocalAuthentication methods
      (LocalAuthentication.supportedAuthenticationTypesAsync as jest.Mock).mockResolvedValue([
        LocalAuthentication.AuthenticationType.FINGERPRINT,
        LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
      ]);

      const result = await getBiometricTypes();
      
      expect(LocalAuthentication.supportedAuthenticationTypesAsync).toHaveBeenCalled();
      expect(result).toEqual(['fingerprint', 'facial_recognition']);
    });

    it('should return empty array when no biometric types are available', async () => {
      // Mock the LocalAuthentication methods
      (LocalAuthentication.supportedAuthenticationTypesAsync as jest.Mock).mockResolvedValue([]);

      const result = await getBiometricTypes();
      
      expect(result).toEqual([]);
    });

    it('should return empty array when an error occurs', async () => {
      // Mock the LocalAuthentication methods to throw an error
      (LocalAuthentication.supportedAuthenticationTypesAsync as jest.Mock).mockRejectedValue(new Error('Test error'));

      const result = await getBiometricTypes();
      
      expect(result).toEqual([]);
    });
  });

  describe('isBiometricEnabled', () => {
    it('should return true when biometric auth is enabled', async () => {
      // Mock SecureStore
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('true');

      const result = await isBiometricEnabled();
      
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('biometric_auth_enabled');
      expect(result).toBe(true);
    });

    it('should return false when biometric auth is disabled', async () => {
      // Mock SecureStore
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('false');

      const result = await isBiometricEnabled();
      
      expect(result).toBe(false);
    });

    it('should return false when no value is stored', async () => {
      // Mock SecureStore
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

      const result = await isBiometricEnabled();
      
      expect(result).toBe(false);
    });

    it('should return false when an error occurs', async () => {
      // Mock SecureStore to throw an error
      (SecureStore.getItemAsync as jest.Mock).mockRejectedValue(new Error('Test error'));

      const result = await isBiometricEnabled();
      
      expect(result).toBe(false);
    });
  });

  describe('enableBiometricAuth', () => {
    it('should enable biometric auth and store credentials', async () => {
      // Mock the functions
      (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(true);
      (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);
      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

      const email = 'test@example.com';
      const password = 'password123';
      
      const result = await enableBiometricAuth(email, password);
      
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('biometric_credentials', JSON.stringify({ email, password }));
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('biometric_auth_enabled', 'true');
      expect(result).toBe(true);
    });

    it('should return false when biometrics are not available', async () => {
      // Mock the functions
      (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(false);
      (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(false);

      const result = await enableBiometricAuth('test@example.com', 'password123');
      
      expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });

    it('should return false when an error occurs', async () => {
      // Mock the functions
      (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(true);
      (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);
      (SecureStore.setItemAsync as jest.Mock).mockRejectedValue(new Error('Test error'));

      const result = await enableBiometricAuth('test@example.com', 'password123');
      
      expect(result).toBe(false);
    });
  });

  describe('disableBiometricAuth', () => {
    it('should disable biometric auth and remove credentials', async () => {
      // Mock SecureStore
      (SecureStore.deleteItemAsync as jest.Mock).mockResolvedValue(undefined);
      (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

      const result = await disableBiometricAuth();
      
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('biometric_credentials');
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('biometric_auth_enabled', 'false');
      expect(result).toBe(true);
    });

    it('should return false when an error occurs', async () => {
      // Mock SecureStore to throw an error
      (SecureStore.deleteItemAsync as jest.Mock).mockRejectedValue(new Error('Test error'));

      const result = await disableBiometricAuth();
      
      expect(result).toBe(false);
    });
  });

  describe('authenticateWithBiometrics', () => {
    it('should return credentials when authentication succeeds', async () => {
      // Mock the functions
      (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
        if (key === 'biometric_auth_enabled') return Promise.resolve('true');
        if (key === 'biometric_credentials') return Promise.resolve(JSON.stringify({ email: 'test@example.com', password: 'password123' }));
        return Promise.resolve(null);
      });
      
      (LocalAuthentication.authenticateAsync as jest.Mock).mockResolvedValue({ success: true });

      const result = await authenticateWithBiometrics();
      
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('biometric_auth_enabled');
      expect(LocalAuthentication.authenticateAsync).toHaveBeenCalled();
      expect(SecureStore.getItemAsync).toHaveBeenCalledWith('biometric_credentials');
      expect(result).toEqual({ email: 'test@example.com', password: 'password123' });
    });

    it('should return null when biometric auth is disabled', async () => {
      // Mock SecureStore
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('false');

      const result = await authenticateWithBiometrics();
      
      expect(LocalAuthentication.authenticateAsync).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('should return null when authentication fails', async () => {
      // Mock the functions
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('true');
      (LocalAuthentication.authenticateAsync as jest.Mock).mockResolvedValue({ success: false });

      const result = await authenticateWithBiometrics();
      
      expect(LocalAuthentication.authenticateAsync).toHaveBeenCalled();
      expect(SecureStore.getItemAsync).not.toHaveBeenCalledWith('biometric_credentials');
      expect(result).toBeNull();
    });

    it('should return null when no credentials are stored', async () => {
      // Mock the functions
      (SecureStore.getItemAsync as jest.Mock).mockImplementation((key) => {
        if (key === 'biometric_auth_enabled') return Promise.resolve('true');
        if (key === 'biometric_credentials') return Promise.resolve(null);
        return Promise.resolve(null);
      });
      
      (LocalAuthentication.authenticateAsync as jest.Mock).mockResolvedValue({ success: true });

      const result = await authenticateWithBiometrics();
      
      expect(result).toBeNull();
    });

    it('should return null when an error occurs', async () => {
      // Mock SecureStore to throw an error
      (SecureStore.getItemAsync as jest.Mock).mockRejectedValue(new Error('Test error'));

      const result = await authenticateWithBiometrics();
      
      expect(result).toBeNull();
    });
  });
});