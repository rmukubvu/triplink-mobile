import AsyncStorage from '@react-native-async-storage/async-storage';
import { storeData, getData, removeData, clearAllData, STORAGE_KEYS } from '../../../src/utils/storage/storageUtils';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage');

describe('Storage Utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  describe('storeData', () => {
    it('should store string data', async () => {
      const key = 'test_key';
      const value = 'test_value';
      
      await storeData(key, value);
      
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(key, JSON.stringify(value));
    });
    
    it('should store object data', async () => {
      const key = 'test_key';
      const value = { name: 'John', age: 30 };
      
      await storeData(key, value);
      
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(key, JSON.stringify(value));
    });
    
    it('should store array data', async () => {
      const key = 'test_key';
      const value = [1, 2, 3];
      
      await storeData(key, value);
      
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(key, JSON.stringify(value));
    });
    
    it('should handle errors', async () => {
      const key = 'test_key';
      const value = 'test_value';
      
      (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('Storage error'));
      
      await expect(storeData(key, value)).rejects.toThrow('Storage error');
    });
  });
  
  describe('getData', () => {
    it('should retrieve string data', async () => {
      const key = 'test_key';
      const value = 'test_value';
      
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify(value));
      
      const result = await getData(key);
      
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(key);
      expect(result).toBe(value);
    });
    
    it('should retrieve object data', async () => {
      const key = 'test_key';
      const value = { name: 'John', age: 30 };
      
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify(value));
      
      const result = await getData(key);
      
      expect(result).toEqual(value);
    });
    
    it('should retrieve array data', async () => {
      const key = 'test_key';
      const value = [1, 2, 3];
      
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify(value));
      
      const result = await getData(key);
      
      expect(result).toEqual(value);
    });
    
    it('should return null for non-existent data', async () => {
      const key = 'non_existent_key';
      
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(null);
      
      const result = await getData(key);
      
      expect(result).toBeNull();
    });
    
    it('should handle errors', async () => {
      const key = 'test_key';
      
      (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('Storage error'));
      
      await expect(getData(key)).rejects.toThrow('Storage error');
    });
  });
  
  describe('removeData', () => {
    it('should remove data', async () => {
      const key = 'test_key';
      
      await removeData(key);
      
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith(key);
    });
    
    it('should handle errors', async () => {
      const key = 'test_key';
      
      (AsyncStorage.removeItem as jest.Mock).mockRejectedValueOnce(new Error('Storage error'));
      
      await expect(removeData(key)).rejects.toThrow('Storage error');
    });
  });
  
  describe('clearAllData', () => {
    it('should clear all data', async () => {
      await clearAllData();
      
      expect(AsyncStorage.clear).toHaveBeenCalled();
    });
    
    it('should handle errors', async () => {
      (AsyncStorage.clear as jest.Mock).mockRejectedValueOnce(new Error('Storage error'));
      
      await expect(clearAllData()).rejects.toThrow('Storage error');
    });
  });
  
  describe('STORAGE_KEYS', () => {
    it('should have the correct keys', () => {
      expect(STORAGE_KEYS).toEqual({
        AUTH_TOKEN: 'auth_token',
        USER_DATA: 'user_data',
        REFRESH_TOKEN: 'refresh_token',
        OFFLINE_ACTIONS: 'offline_actions',
        TRACKING_SETTINGS: 'tracking_settings',
        APP_SETTINGS: 'app_settings',
      });
    });
  });
});