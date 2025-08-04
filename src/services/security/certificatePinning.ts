/**
 * Certificate Pinning Service
 * 
 * This service implements certificate pinning for API requests to protect against
 * man-in-the-middle attacks by validating the server's SSL certificate.
 */

import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '../../constants/api';

// Storage key for pinned certificates
const PINNED_CERTIFICATES_KEY = 'pinned_certificates';

// Default pinned certificates (SHA-256 fingerprints)
// In a real app, these would be the actual certificate fingerprints of your API servers
const DEFAULT_PINNED_CERTIFICATES = {
  'api.triplink.com': [
    'sha256/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', // Primary certificate
    'sha256/BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB=' // Backup certificate
  ]
};

/**
 * Certificate pinning service
 */
export class CertificatePinningService {
  private static instance: CertificatePinningService;
  private pinnedCertificates: Record<string, string[]> = {};
  private isInitialized = false;
  
  /**
   * Get singleton instance
   */
  public static getInstance(): CertificatePinningService {
    if (!CertificatePinningService.instance) {
      CertificatePinningService.instance = new CertificatePinningService();
    }
    return CertificatePinningService.instance;
  }
  
  /**
   * Private constructor
   */
  private constructor() {}
  
  /**
   * Initialize the service
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }
    
    try {
      // Load pinned certificates from secure storage
      const storedCertificates = await SecureStore.getItemAsync(PINNED_CERTIFICATES_KEY);
      
      if (storedCertificates) {
        this.pinnedCertificates = JSON.parse(storedCertificates);
      } else {
        // Use default certificates if none are stored
        this.pinnedCertificates = DEFAULT_PINNED_CERTIFICATES;
        await this.savePinnedCertificates();
      }
      
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize certificate pinning:', error);
      // Fall back to default certificates
      this.pinnedCertificates = DEFAULT_PINNED_CERTIFICATES;
      this.isInitialized = true;
    }
  }
  
  /**
   * Save pinned certificates to secure storage
   */
  private async savePinnedCertificates(): Promise<void> {
    try {
      await SecureStore.setItemAsync(
        PINNED_CERTIFICATES_KEY,
        JSON.stringify(this.pinnedCertificates)
      );
    } catch (error) {
      console.error('Failed to save pinned certificates:', error);
    }
  }
  
  /**
   * Update pinned certificates
   * @param hostname Hostname
   * @param certificates Certificate fingerprints
   */
  public async updatePinnedCertificates(
    hostname: string,
    certificates: string[]
  ): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    this.pinnedCertificates[hostname] = certificates;
    await this.savePinnedCertificates();
  }
  
  /**
   * Get pinned certificates for a hostname
   * @param hostname Hostname
   */
  public async getPinnedCertificates(hostname: string): Promise<string[]> {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    return this.pinnedCertificates[hostname] || [];
  }
  
  /**
   * Verify certificate against pinned certificates
   * @param hostname Hostname
   * @param certificate Certificate to verify
   */
  public async verifyCertificate(
    hostname: string,
    certificate: string
  ): Promise<boolean> {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    const pinnedCerts = this.pinnedCertificates[hostname];
    if (!pinnedCerts || pinnedCerts.length === 0) {
      // No pinned certificates for this hostname
      console.warn(`No pinned certificates for hostname: ${hostname}`);
      return false;
    }
    
    return pinnedCerts.includes(certificate);
  }
  
  /**
   * Create a fetch function with certificate pinning
   */
  public createFetchWithPinning(): typeof fetch {
    // Extract hostname from API_BASE_URL
    const url = new URL(API_BASE_URL);
    const hostname = url.hostname;
    
    // On Android, we can use the native module for certificate pinning
    if (Platform.OS === 'android') {
      // In a real implementation, this would use a native module
      // For this example, we'll just wrap the standard fetch
      return async (input: RequestInfo, init?: RequestInit) => {
        try {
          // Perform the fetch
          const response = await fetch(input, init);
          
          // In a real implementation, the native module would verify the certificate
          // and throw an error if it doesn't match
          
          return response;
        } catch (error) {
          console.error('Fetch with certificate pinning failed:', error);
          throw new Error('Certificate validation failed');
        }
      };
    }
    
    // On iOS, we can use the native module for certificate pinning
    if (Platform.OS === 'ios') {
      // In a real implementation, this would use a native module
      // For this example, we'll just wrap the standard fetch
      return async (input: RequestInfo, init?: RequestInit) => {
        try {
          // Perform the fetch
          const response = await fetch(input, init);
          
          // In a real implementation, the native module would verify the certificate
          // and throw an error if it doesn't match
          
          return response;
        } catch (error) {
          console.error('Fetch with certificate pinning failed:', error);
          throw new Error('Certificate validation failed');
        }
      };
    }
    
    // For other platforms, just use the standard fetch
    return fetch;
  }
}

// Export singleton instance
export const certificatePinningService = CertificatePinningService.getInstance();