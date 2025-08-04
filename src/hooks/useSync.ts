import { useCallback, useEffect, useState } from 'react';
import { SyncService, ConflictResolutionStrategy, SyncConflict } from '../services/sync/syncService';
import { useAppSelector } from '../state/hooks/useAppSelector';
import NetInfo from '@react-native-community/netinfo';

/**
 * Hook for using the sync service
 */
export const useSync = () => {
  const syncService = SyncService.getInstance();
  const { isSyncing, syncProgress, lastSyncTimestamp } = useAppSelector(state => state.cache);
  const { isOffline } = useAppSelector(state => state.cache);
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  
  // Initialize sync service
  useEffect(() => {
    syncService.initialize();
    
    return () => {
      syncService.cleanup();
    };
  }, []);
  
  // Update conflicts state when needed
  useEffect(() => {
    if (!isSyncing) {
      // Update conflicts after sync is complete
      setConflicts(syncService.getPendingConflicts());
    }
  }, [isSyncing]);
  
  /**
   * Start sync process
   */
  const startSync = useCallback(async () => {
    if (isSyncing || isOffline) {
      return false;
    }
    
    return await syncService.sync();
  }, [isSyncing, isOffline]);
  
  /**
   * Set conflict resolution strategy
   */
  const setConflictStrategy = useCallback(async (strategy: ConflictResolutionStrategy) => {
    await syncService.setConflictResolutionStrategy(strategy);
  }, []);
  
  /**
   * Get current conflict resolution strategy
   */
  const getConflictStrategy = useCallback(() => {
    return syncService.getConflictResolutionStrategy();
  }, []);
  
  /**
   * Manually resolve a conflict
   */
  const resolveConflict = useCallback(async (conflictId: string, useServerData: boolean) => {
    await syncService.manuallyResolveConflict(conflictId, useServerData);
    setConflicts(syncService.getPendingConflicts());
  }, []);
  
  /**
   * Check if device is online
   */
  const checkOnlineStatus = useCallback(async () => {
    const netInfo = await NetInfo.fetch();
    return netInfo.isConnected === true;
  }, []);
  
  return {
    isSyncing,
    syncProgress,
    lastSyncTimestamp,
    isOffline,
    conflicts,
    startSync,
    setConflictStrategy,
    getConflictStrategy,
    resolveConflict,
    checkOnlineStatus,
  };
};