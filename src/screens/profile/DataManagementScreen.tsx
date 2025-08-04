import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { Screen } from '../../components/layout/Screen';
import { Typography, Card, Divider, Button } from '../../components/ui/index';
import { colors, spacing } from '../../theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Switch, List, ProgressBar } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppDispatch, useAppSelector } from '../../state/hooks/useAppDispatch';
import { clearCacheThunk } from '../../state/slices/cacheSlice';
import { CacheService } from '../../services/cache/cacheService';
import { OfflineQueueService } from '../../services/offline/offlineQueue.service';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

// Settings keys
const DATA_COMPRESSION_KEY = '@triplink:dataCompression';
const IMAGE_QUALITY_KEY = '@triplink:imageQuality';
const BACKGROUND_SYNC_KEY = '@triplink:backgroundSync';
const AUTO_CLEAR_CACHE_KEY = '@triplink:autoClearCache';
const CACHE_MAX_AGE_KEY = '@triplink:cacheMaxAge';

// Default settings
const defaultSettings = {
  dataCompression: true,
  imageQuality: 'medium', // low, medium, high
  backgroundSync: true,
  autoClearCache: false,
  cacheMaxAge: 7, // days
};

// Types
type ImageQuality = 'low' | 'medium' | 'high';

interface DataUsageStats {
  cacheSize: number;
  offlineQueueSize: number;
  lastCleared: number | null;
}

export const DataManagementScreen = () => {
  const dispatch = useAppDispatch();
  const isOffline = useAppSelector(state => state.cache.isOffline);
  const queuedActions = useAppSelector(state => state.cache.queuedActions);
  
  // State for settings
  const [dataCompression, setDataCompression] = useState(defaultSettings.dataCompression);
  const [imageQuality, setImageQuality] = useState<ImageQuality>(defaultSettings.imageQuality);
  const [backgroundSync, setBackgroundSync] = useState(defaultSettings.backgroundSync);
  const [autoClearCache, setAutoClearCache] = useState(defaultSettings.autoClearCache);
  const [cacheMaxAge, setCacheMaxAge] = useState(defaultSettings.cacheMaxAge);
  
  // State for data usage stats
  const [dataUsageStats, setDataUsageStats] = useState<DataUsageStats>({
    cacheSize: 0,
    offlineQueueSize: 0,
    lastCleared: null,
  });
  
  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  
  // Load settings and stats on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        
        // Load settings
        await loadSettings();
        
        // Load data usage stats
        await loadDataUsageStats();
      } catch (error) {
        console.error('Error loading data management settings:', error);
        Alert.alert('Error', 'Failed to load data management settings.');
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);
  
  // Load settings from AsyncStorage
  const loadSettings = async () => {
    try {
      // Load data compression setting
      const savedDataCompression = await AsyncStorage.getItem(DATA_COMPRESSION_KEY);
      if (savedDataCompression !== null) {
        setDataCompression(savedDataCompression === 'true');
      }
      
      // Load image quality setting
      const savedImageQuality = await AsyncStorage.getItem(IMAGE_QUALITY_KEY);
      if (savedImageQuality) {
        setImageQuality(savedImageQuality as ImageQuality);
      }
      
      // Load background sync setting
      const savedBackgroundSync = await AsyncStorage.getItem(BACKGROUND_SYNC_KEY);
      if (savedBackgroundSync !== null) {
        setBackgroundSync(savedBackgroundSync === 'true');
      }
      
      // Load auto clear cache setting
      const savedAutoClearCache = await AsyncStorage.getItem(AUTO_CLEAR_CACHE_KEY);
      if (savedAutoClearCache !== null) {
        setAutoClearCache(savedAutoClearCache === 'true');
      }
      
      // Load cache max age setting
      const savedCacheMaxAge = await AsyncStorage.getItem(CACHE_MAX_AGE_KEY);
      if (savedCacheMaxAge) {
        setCacheMaxAge(parseInt(savedCacheMaxAge, 10));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      throw error;
    }
  };
  
  // Load data usage statistics
  const loadDataUsageStats = async () => {
    try {
      // Get cache size (this is an estimation since AsyncStorage doesn't provide size info)
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith('api_cache_'));
      
      let totalSize = 0;
      for (const key of cacheKeys) {
        const value = await AsyncStorage.getItem(key);
        if (value) {
          totalSize += value.length;
        }
      }
      
      // Get offline queue size
      const offlineQueueSize = queuedActions.length;
      
      // Get last cleared timestamp
      const lastClearedStr = await AsyncStorage.getItem('@triplink:lastCacheCleared');
      const lastCleared = lastClearedStr ? parseInt(lastClearedStr, 10) : null;
      
      setDataUsageStats({
        cacheSize: totalSize,
        offlineQueueSize,
        lastCleared,
      });
    } catch (error) {
      console.error('Error loading data usage stats:', error);
      throw error;
    }
  };
  
  // Toggle data compression
  const toggleDataCompression = async (value: boolean) => {
    try {
      setDataCompression(value);
      await AsyncStorage.setItem(DATA_COMPRESSION_KEY, value.toString());
      // In a real app, we would apply the data compression setting to API requests
    } catch (error) {
      console.error('Error toggling data compression:', error);
      Alert.alert('Error', 'Failed to update data compression setting.');
    }
  };
  
  // Set image quality
  const setImageQualitySetting = async (quality: ImageQuality) => {
    try {
      setImageQuality(quality);
      await AsyncStorage.setItem(IMAGE_QUALITY_KEY, quality);
      // In a real app, we would apply the image quality setting to image loading
    } catch (error) {
      console.error('Error setting image quality:', error);
      Alert.alert('Error', 'Failed to update image quality setting.');
    }
  };
  
  // Toggle background sync
  const toggleBackgroundSync = async (value: boolean) => {
    try {
      setBackgroundSync(value);
      await AsyncStorage.setItem(BACKGROUND_SYNC_KEY, value.toString());
      // In a real app, we would configure background sync accordingly
    } catch (error) {
      console.error('Error toggling background sync:', error);
      Alert.alert('Error', 'Failed to update background sync setting.');
    }
  };
  
  // Toggle auto clear cache
  const toggleAutoClearCache = async (value: boolean) => {
    try {
      setAutoClearCache(value);
      await AsyncStorage.setItem(AUTO_CLEAR_CACHE_KEY, value.toString());
      // In a real app, we would set up a mechanism to auto-clear cache
    } catch (error) {
      console.error('Error toggling auto clear cache:', error);
      Alert.alert('Error', 'Failed to update auto clear cache setting.');
    }
  };
  
  // Set cache max age
  const setCacheMaxAgeSetting = async (days: number) => {
    try {
      setCacheMaxAge(days);
      await AsyncStorage.setItem(CACHE_MAX_AGE_KEY, days.toString());
      // In a real app, we would apply the cache max age setting
    } catch (error) {
      console.error('Error setting cache max age:', error);
      Alert.alert('Error', 'Failed to update cache max age setting.');
    }
  };
  
  // Handle clear cache
  const handleClearCache = async () => {
    Alert.alert(
      'Clear Cache',
      'Are you sure you want to clear all cached data? This will not affect your offline queued actions.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsClearingCache(true);
              await dispatch(clearCacheThunk()).unwrap();
              await AsyncStorage.setItem('@triplink:lastCacheCleared', Date.now().toString());
              await loadDataUsageStats();
              Alert.alert('Success', 'Cache cleared successfully.');
            } catch (error) {
              console.error('Failed to clear cache:', error);
              Alert.alert('Error', 'Failed to clear cache.');
            } finally {
              setIsClearingCache(false);
            }
          }
        }
      ]
    );
  };
  
  // Handle clear offline queue
  const handleClearOfflineQueue = () => {
    Alert.alert(
      'Clear Offline Queue',
      'Are you sure you want to clear all pending offline actions? This cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              const offlineQueueService = OfflineQueueService.getInstance();
              await offlineQueueService.clearAllActions();
              await loadDataUsageStats();
              Alert.alert('Success', 'Offline queue cleared successfully.');
            } catch (error) {
              console.error('Failed to clear offline queue:', error);
              Alert.alert('Error', 'Failed to clear offline queue.');
            }
          }
        }
      ]
    );
  };
  
  // Format bytes to human-readable size
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  
  // Format date for display
  const formatDate = (timestamp: number | null): string => {
    if (!timestamp) return 'Never';
    return new Date(timestamp).toLocaleString();
  };
  
  // Export data as JSON
  const exportData = async () => {
    try {
      setIsExporting(true);
      
      // Collect all data to export
      const allKeys = await AsyncStorage.getAllKeys();
      const allData: Record<string, any> = {};
      
      for (const key of allKeys) {
        // Skip secure storage keys
        if (key.startsWith('secure_')) continue;
        
        const value = await AsyncStorage.getItem(key);
        if (value) {
          try {
            allData[key] = JSON.parse(value);
          } catch {
            allData[key] = value;
          }
        }
      }
      
      // Create export file
      const exportData = {
        timestamp: Date.now(),
        appVersion: '1.0.0', // In a real app, get this from app config
        data: allData
      };
      
      const exportString = JSON.stringify(exportData, null, 2);
      const fileUri = `${FileSystem.cacheDirectory}triplink_data_export_${Date.now()}.json`;
      
      await FileSystem.writeAsStringAsync(fileUri, exportString);
      
      // Share the file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Export TripLink Data',
          UTI: 'public.json'
        });
      } else {
        Alert.alert('Error', 'Sharing is not available on this device.');
      }
    } catch (error) {
      console.error('Failed to export data:', error);
      Alert.alert('Error', 'Failed to export data.');
    } finally {
      setIsExporting(false);
    }
  };
  
  // Import data from JSON
  const importData = async () => {
    try {
      setIsImporting(true);
      
      // Pick a document
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true
      });
      
      if (result.canceled) {
        setIsImporting(false);
        return;
      }
      
      // Read the file
      const fileContent = await FileSystem.readAsStringAsync(result.assets[0].uri);
      const importData = JSON.parse(fileContent);
      
      // Validate the import data
      if (!importData.data || typeof importData.data !== 'object') {
        throw new Error('Invalid import data format');
      }
      
      // Confirm import
      Alert.alert(
        'Import Data',
        'Are you sure you want to import this data? This will overwrite your current settings and cached data.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => setIsImporting(false)
          },
          {
            text: 'Import',
            onPress: async () => {
              try {
                // Import the data
                for (const [key, value] of Object.entries(importData.data)) {
                  // Skip secure storage keys
                  if (key.startsWith('secure_')) continue;
                  
                  await AsyncStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
                }
                
                // Reload settings and stats
                await loadSettings();
                await loadDataUsageStats();
                
                Alert.alert('Success', 'Data imported successfully. Some settings may require app restart to take effect.');
              } catch (error) {
                console.error('Failed to import data:', error);
                Alert.alert('Error', 'Failed to import data.');
              } finally {
                setIsImporting(false);
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Failed to import data:', error);
      Alert.alert('Error', 'Failed to import data. Make sure the file is a valid TripLink export.');
      setIsImporting(false);
    }
  };
  
  if (isLoading) {
    return (
      <Screen>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary.main} />
          <Typography variant="body1" style={styles.loadingText}>
            Loading data management settings...
          </Typography>
        </View>
      </Screen>
    );
  }
  
  return (
    <Screen scrollable>
      <Typography variant="h4" style={styles.screenTitle}>
        Data Management
      </Typography>
      
      {/* Data Usage Statistics */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Data Usage Statistics
        </Typography>
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Cache Size</Typography>
          <Typography variant="body2" color={colors.text.secondary}>
            {formatBytes(dataUsageStats.cacheSize)}
          </Typography>
        </View>
        
        <Divider />
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Offline Queue</Typography>
          <Typography variant="body2" color={colors.text.secondary}>
            {dataUsageStats.offlineQueueSize} pending actions
          </Typography>
        </View>
        
        <Divider />
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Last Cache Clear</Typography>
          <Typography variant="body2" color={colors.text.secondary}>
            {formatDate(dataUsageStats.lastCleared)}
          </Typography>
        </View>
        
        <View style={styles.actionButtons}>
          <Button
            title="Refresh Stats"
            onPress={() => loadDataUsageStats()}
            variant="outline"
            leftIcon={<Ionicons name="refresh-outline" size={18} color={colors.primary.main} />}
          />
        </View>
      </Card>
      
      {/* Data Compression Settings */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Data Usage Settings
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Configure how the app uses your mobile data.
        </Typography>
        
        <View style={styles.settingItem}>
          <View>
            <Typography variant="body1">Data Compression</Typography>
            <Typography variant="caption" color={colors.text.secondary}>
              Compress API requests and responses to reduce data usage
            </Typography>
          </View>
          <Switch
            value={dataCompression}
            onValueChange={toggleDataCompression}
            color={colors.primary.main}
          />
        </View>
        
        <Divider />
        
        <View style={styles.settingItem}>
          <View>
            <Typography variant="body1">Background Sync</Typography>
            <Typography variant="caption" color={colors.text.secondary}>
              Allow the app to sync data in the background
            </Typography>
          </View>
          <Switch
            value={backgroundSync}
            onValueChange={toggleBackgroundSync}
            color={colors.primary.main}
          />
        </View>
        
        <Divider />
        
        <Typography variant="body1" style={styles.subSectionTitle}>Image Quality</Typography>
        
        <View style={styles.radioGroup}>
          <View style={styles.radioItem}>
            <View style={styles.radioButton}>
              <Ionicons
                name={imageQuality === 'low' ? 'radio-button-on' : 'radio-button-off'}
                size={24}
                color={colors.primary.main}
                onPress={() => setImageQualitySetting('low')}
              />
            </View>
            <View style={styles.radioLabel}>
              <Typography variant="body1">Low</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Lowest quality, minimum data usage
              </Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <View style={styles.radioButton}>
              <Ionicons
                name={imageQuality === 'medium' ? 'radio-button-on' : 'radio-button-off'}
                size={24}
                color={colors.primary.main}
                onPress={() => setImageQualitySetting('medium')}
              />
            </View>
            <View style={styles.radioLabel}>
              <Typography variant="body1">Medium</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Balanced quality and data usage (recommended)
              </Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <View style={styles.radioButton}>
              <Ionicons
                name={imageQuality === 'high' ? 'radio-button-on' : 'radio-button-off'}
                size={24}
                color={colors.primary.main}
                onPress={() => setImageQualitySetting('high')}
              />
            </View>
            <View style={styles.radioLabel}>
              <Typography variant="body1">High</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Highest quality, maximum data usage
              </Typography>
            </View>
          </View>
        </View>
      </Card>
      
      {/* Cache Management */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Cache Management
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Manage how the app stores data on your device.
        </Typography>
        
        <View style={styles.settingItem}>
          <View>
            <Typography variant="body1">Auto-Clear Cache</Typography>
            <Typography variant="caption" color={colors.text.secondary}>
              Automatically clear old cached data
            </Typography>
          </View>
          <Switch
            value={autoClearCache}
            onValueChange={toggleAutoClearCache}
            color={colors.primary.main}
          />
        </View>
        
        {autoClearCache && (
          <>
            <Divider />
            
            <Typography variant="body1" style={styles.subSectionTitle}>Cache Max Age</Typography>
            
            <View style={styles.sliderContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Clear cache data older than {cacheMaxAge} days
              </Typography>
              <View style={styles.sliderTrack}>
                <ProgressBar
                  progress={cacheMaxAge / 30}
                  color={colors.primary.main}
                  style={styles.slider}
                />
              </View>
              <View style={styles.sliderLabels}>
                <Typography variant="caption" color={colors.text.secondary}>1 day</Typography>
                <Typography variant="caption" color={colors.text.secondary}>30 days</Typography>
              </View>
            </View>
            
            <View style={styles.buttonGroup}>
              <Button
                title="1 Day"
                onPress={() => setCacheMaxAgeSetting(1)}
                variant={cacheMaxAge === 1 ? 'primary' : 'outline'}
                size="small"
              />
              <Button
                title="7 Days"
                onPress={() => setCacheMaxAgeSetting(7)}
                variant={cacheMaxAge === 7 ? 'primary' : 'outline'}
                size="small"
              />
              <Button
                title="14 Days"
                onPress={() => setCacheMaxAgeSetting(14)}
                variant={cacheMaxAge === 14 ? 'primary' : 'outline'}
                size="small"
              />
              <Button
                title="30 Days"
                onPress={() => setCacheMaxAgeSetting(30)}
                variant={cacheMaxAge === 30 ? 'primary' : 'outline'}
                size="small"
              />
            </View>
          </>
        )}
        
        <View style={styles.actionButtons}>
          <Button
            title="Clear Cache"
            onPress={handleClearCache}
            variant="outline"
            leftIcon={<Ionicons name="trash-outline" size={18} color={colors.primary.main} />}
            loading={isClearingCache}
            disabled={isClearingCache}
          />
          
          {dataUsageStats.offlineQueueSize > 0 && (
            <Button
              title="Clear Offline Queue"
              onPress={handleClearOfflineQueue}
              variant="outline"
              leftIcon={<Ionicons name="trash-outline" size={18} color={colors.error.main} />}
              style={{ marginTop: spacing.sm }}
              textColor={colors.error.main}
            />
          )}
        </View>
      </Card>
      
      {/* Data Export/Import */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Data Export & Import
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Export your app data for backup or transfer to another device.
        </Typography>
        
        <View style={styles.actionButtons}>
          <Button
            title="Export Data"
            onPress={exportData}
            variant="outline"
            leftIcon={<Ionicons name="download-outline" size={18} color={colors.primary.main} />}
            loading={isExporting}
            disabled={isExporting || isOffline}
          />
          
          <Button
            title="Import Data"
            onPress={importData}
            variant="outline"
            leftIcon={<Ionicons name="upload-outline" size={18} color={colors.primary.main} />}
            style={{ marginTop: spacing.sm }}
            loading={isImporting}
            disabled={isImporting || isOffline}
          />
        </View>
        
        <Typography variant="caption" color={colors.text.secondary} style={styles.note}>
          Note: Exported data does not include secure information like authentication tokens.
        </Typography>
      </Card>
      
      <View style={styles.footer}>
        <Typography variant="caption" color={colors.text.secondary} align="center">
          Changes are saved automatically
        </Typography>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenTitle: {
    marginBottom: spacing.md,
  },
  card: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  subSectionTitle: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  description: {
    marginBottom: spacing.md,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  radioGroup: {
    marginTop: spacing.xs,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  radioButton: {
    width: 40,
    alignItems: 'center',
  },
  radioLabel: {
    marginLeft: spacing.xs,
    flex: 1,
  },
  sliderContainer: {
    marginVertical: spacing.md,
  },
  sliderTrack: {
    marginVertical: spacing.sm,
  },
  slider: {
    height: 8,
    borderRadius: 4,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  actionButtons: {
    marginTop: spacing.md,
  },
  note: {
    marginTop: spacing.md,
    fontStyle: 'italic',
  },
  footer: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
  },
});

export default DataManagementScreen;