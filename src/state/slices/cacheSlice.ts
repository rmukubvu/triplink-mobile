import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CacheService } from '../../services/cache/cacheService';
import { ActionStatus, OfflineAction } from '../../services/offline/offlineQueue.service';

interface CacheState {
  lastSyncTimestamp: number | null;
  isSyncing: boolean;
  syncProgress: number;
  resourceTimestamps: Record<string, number>;
  queuedActions: OfflineAction[];
  isOffline: boolean;
}

const initialState: CacheState = {
  lastSyncTimestamp: null,
  isSyncing: false,
  syncProgress: 0,
  resourceTimestamps: {},
  queuedActions: [],
  isOffline: false,
};

const cacheSlice = createSlice({
  name: 'cache',
  initialState,
  reducers: {
    syncStarted(state) {
      state.isSyncing = true;
      state.syncProgress = 0;
    },
    syncProgress(state, action: PayloadAction<number>) {
      state.syncProgress = action.payload;
    },
    syncCompleted(state) {
      state.isSyncing = false;
      state.syncProgress = 100;
      state.lastSyncTimestamp = Date.now();
    },
    syncFailed(state) {
      state.isSyncing = false;
    },
    resourceUpdated(state, action: PayloadAction<string>) {
      state.resourceTimestamps[action.payload] = Date.now();
    },
    clearCache(state) {
      // Clear cache in AsyncStorage is handled by the thunk
      // Reset the state
      state.lastSyncTimestamp = null;
      state.resourceTimestamps = {};
    },
    setOfflineStatus(state, action: PayloadAction<boolean>) {
      state.isOffline = action.payload;
    },
    // Offline queue actions
    addQueuedAction(state, action: PayloadAction<OfflineAction>) {
      const existingIndex = state.queuedActions.findIndex(item => item.id === action.payload.id);
      if (existingIndex === -1) {
        state.queuedActions.push(action.payload);
      }
    },
    removeQueuedAction(state, action: PayloadAction<string>) {
      state.queuedActions = state.queuedActions.filter(item => item.id !== action.payload);
    },
    updateQueuedActionStatus(state, action: PayloadAction<{ 
      id: string; 
      status: ActionStatus;
      retryCount?: number;
    }>) {
      const { id, status, retryCount } = action.payload;
      const actionIndex = state.queuedActions.findIndex(item => item.id === id);
      
      if (actionIndex !== -1) {
        state.queuedActions[actionIndex].status = status;
        if (retryCount !== undefined) {
          state.queuedActions[actionIndex].retryCount = retryCount;
        }
      }
    },
    clearQueuedActions(state) {
      state.queuedActions = [];
    },
  },
});

// Export actions
export const {
  syncStarted,
  syncProgress,
  syncCompleted,
  syncFailed,
  resourceUpdated,
  clearCache,
  setOfflineStatus,
  addQueuedAction,
  removeQueuedAction,
  updateQueuedActionStatus,
  clearQueuedActions,
} = cacheSlice.actions;

// Thunks
export const clearCacheThunk = () => async (dispatch: any) => {
  try {
    await CacheService.clear();
    dispatch(clearCache());
  } catch (error) {
    console.error('Failed to clear cache:', error);
  }
};

export const invalidateCacheForResource = (resource: string) => async (dispatch: any) => {
  try {
    await CacheService.invalidateByPattern(resource);
    dispatch(resourceUpdated(resource));
  } catch (error) {
    console.error(`Failed to invalidate cache for ${resource}:`, error);
  }
};

export default cacheSlice.reducer;