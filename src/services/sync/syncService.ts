import { store } from '../../state/store';
import { 
  syncStarted, 
  syncProgress, 
  syncCompleted, 
  syncFailed,
  resourceUpdated
} from '../../state/slices/cacheSlice';
import { OfflineQueueService } from '../offline/offlineQueue.service';
import { CacheService } from '../cache/cacheService';
import { ApiService } from '../api.service';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Constants
const SYNC_RESOURCES = [
  'trips',
  'shipments',
  'loads',
  'messages',
  'notifications',
  'user'
];

const LAST_SYNC_TIMESTAMPS_KEY = 'last_sync_timestamps';
const SYNC_CONFLICT_RESOLUTION_KEY = 'sync_conflict_resolution';

// Conflict resolution strategies
export enum ConflictResolutionStrategy {
  SERVER_WINS = 'server_wins',
  CLIENT_WINS = 'client_wins',
  MANUAL = 'manual'
}

// Default conflict resolution strategy
const DEFAULT_CONFLICT_RESOLUTION = ConflictResolutionStrategy.SERVER_WINS;

// Sync conflict interface
export interface SyncConflict {
  resourceType: string;
  resourceId: string;
  serverData: any;
  clientData: any;
  resolved: boolean;
  resolution?: ConflictResolutionStrategy;
}

/**
 * Service for data synchronization between local cache and server
 */
export class SyncService {
  private static instance: SyncService;
  private apiService: ApiService;
  private offlineQueueService: OfflineQueueService;
  private isSyncing: boolean = false;
  private unsubscribeNetInfo: (() => void) | null = null;
  private resourceTimestamps: Record<string, number> = {};
  private conflicts: SyncConflict[] = [];
  private conflictResolutionStrategy: ConflictResolutionStrategy = DEFAULT_CONFLICT_RESOLUTION;

  private constructor() {
    this.apiService = new ApiService();
    this.offlineQueueService = OfflineQueueService.getInstance();
    this.loadResourceTimestamps();
    this.loadConflictResolutionStrategy();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  /**
   * Initialize the sync service
   */
  public async initialize(): Promise<void> {
    // Set up network change listener
    this.setupNetworkListener();
    
    // Load saved timestamps
    await this.loadResourceTimestamps();
    
    // Load conflict resolution strategy
    await this.loadConflictResolutionStrategy();
  }

  /**
   * Set up network change listener
   */
  private setupNetworkListener(): void {
    // Remove existing listener if any
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
    }

    // Subscribe to network state changes
    this.unsubscribeNetInfo = NetInfo.addEventListener(state => {
      // If we're coming back online, trigger sync
      if (state.isConnected === true) {
        this.syncWhenOnline();
      }
    });
  }

  /**
   * Sync when online
   */
  private async syncWhenOnline(): Promise<void> {
    // Check if we have queued actions
    const queuedActionsCount = this.offlineQueueService.getPendingActionsCount();
    
    if (queuedActionsCount > 0) {
      // Start sync process
      await this.sync();
    }
  }

  /**
   * Load resource timestamps from storage
   */
  private async loadResourceTimestamps(): Promise<void> {
    try {
      const timestampsJson = await AsyncStorage.getItem(LAST_SYNC_TIMESTAMPS_KEY);
      if (timestampsJson) {
        this.resourceTimestamps = JSON.parse(timestampsJson);
      }
    } catch (error) {
      console.error('Failed to load resource timestamps:', error);
    }
  }

  /**
   * Save resource timestamps to storage
   */
  private async saveResourceTimestamps(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        LAST_SYNC_TIMESTAMPS_KEY,
        JSON.stringify(this.resourceTimestamps)
      );
    } catch (error) {
      console.error('Failed to save resource timestamps:', error);
    }
  }

  /**
   * Load conflict resolution strategy from storage
   */
  private async loadConflictResolutionStrategy(): Promise<void> {
    try {
      const strategy = await AsyncStorage.getItem(SYNC_CONFLICT_RESOLUTION_KEY);
      if (strategy) {
        this.conflictResolutionStrategy = strategy as ConflictResolutionStrategy;
      }
    } catch (error) {
      console.error('Failed to load conflict resolution strategy:', error);
    }
  }

  /**
   * Save conflict resolution strategy to storage
   */
  private async saveConflictResolutionStrategy(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        SYNC_CONFLICT_RESOLUTION_KEY,
        this.conflictResolutionStrategy
      );
    } catch (error) {
      console.error('Failed to save conflict resolution strategy:', error);
    }
  }

  /**
   * Set conflict resolution strategy
   */
  public async setConflictResolutionStrategy(
    strategy: ConflictResolutionStrategy
  ): Promise<void> {
    this.conflictResolutionStrategy = strategy;
    await this.saveConflictResolutionStrategy();
  }

  /**
   * Get conflict resolution strategy
   */
  public getConflictResolutionStrategy(): ConflictResolutionStrategy {
    return this.conflictResolutionStrategy;
  }

  /**
   * Start synchronization process
   */
  public async sync(): Promise<boolean> {
    // Check if already syncing
    if (this.isSyncing) {
      return false;
    }

    // Check network connectivity
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      return false;
    }

    this.isSyncing = true;
    store.dispatch(syncStarted());

    try {
      // Step 1: Process offline queue first
      await this.processOfflineQueue();
      store.dispatch(syncProgress(30));

      // Step 2: Sync each resource
      await this.syncResources();
      store.dispatch(syncProgress(70));

      // Step 3: Resolve any conflicts
      await this.resolveConflicts();
      store.dispatch(syncProgress(90));

      // Step 4: Update timestamps
      this.updateResourceTimestamps();
      await this.saveResourceTimestamps();

      // Complete sync
      store.dispatch(syncCompleted());
      this.isSyncing = false;
      return true;
    } catch (error) {
      console.error('Sync failed:', error);
      store.dispatch(syncFailed());
      this.isSyncing = false;
      return false;
    }
  }

  /**
   * Process offline queue
   */
  private async processOfflineQueue(): Promise<void> {
    await this.offlineQueueService.processQueue();
  }

  /**
   * Sync resources with server
   */
  private async syncResources(): Promise<void> {
    const totalResources = SYNC_RESOURCES.length;
    let completedResources = 0;

    for (const resource of SYNC_RESOURCES) {
      try {
        // Get last sync timestamp for this resource
        const lastSync = this.resourceTimestamps[resource] || 0;
        
        // Fetch updates from server since last sync
        const endpoint = `/sync/${resource}?since=${lastSync}`;
        const updates = await this.apiService.get(endpoint, { 
          useCache: false,
          forceRefresh: true
        });
        
        // Process updates
        if (updates && Array.isArray(updates) && updates.length > 0) {
          await this.processResourceUpdates(resource, updates);
        }
        
        // Update progress
        completedResources++;
        const progressPercent = Math.floor((completedResources / totalResources) * 40) + 30;
        store.dispatch(syncProgress(progressPercent));
        
        // Update resource timestamp in Redux
        store.dispatch(resourceUpdated(resource));
      } catch (error) {
        console.error(`Failed to sync resource ${resource}:`, error);
        // Continue with next resource
      }
    }
  }

  /**
   * Process resource updates
   */
  private async processResourceUpdates(
    resource: string, 
    updates: any[]
  ): Promise<void> {
    for (const update of updates) {
      try {
        // Check for conflicts
        const conflict = await this.checkForConflict(resource, update);
        
        if (conflict) {
          // Add to conflicts list
          this.conflicts.push(conflict);
        } else {
          // No conflict, update local cache
          await this.updateLocalCache(resource, update);
        }
      } catch (error) {
        console.error(`Failed to process update for ${resource}:`, error);
      }
    }
  }

  /**
   * Check for conflict between server and local data
   */
  private async checkForConflict(
    resource: string,
    serverData: any
  ): Promise<SyncConflict | null> {
    // Skip if no ID
    if (!serverData.id) {
      return null;
    }
    
    // Generate cache key
    const cacheKey = `${resource}_${serverData.id}`;
    
    // Get local data
    const localData = await CacheService.get(cacheKey);
    
    // If no local data, no conflict
    if (!localData) {
      return null;
    }
    
    // Check if data has been modified locally
    if (localData._locallyModified === true) {
      // We have a conflict
      return {
        resourceType: resource,
        resourceId: serverData.id,
        serverData,
        clientData: localData,
        resolved: false
      };
    }
    
    return null;
  }

  /**
   * Update local cache with server data
   */
  private async updateLocalCache(
    resource: string,
    data: any
  ): Promise<void> {
    if (!data.id) {
      return;
    }
    
    // Generate cache key
    const cacheKey = `${resource}_${data.id}`;
    
    // Update cache
    await CacheService.set(cacheKey, data);
  }

  /**
   * Resolve conflicts based on strategy
   */
  private async resolveConflicts(): Promise<void> {
    if (this.conflicts.length === 0) {
      return;
    }
    
    for (const conflict of this.conflicts) {
      try {
        await this.resolveConflict(conflict);
      } catch (error) {
        console.error('Failed to resolve conflict:', error);
      }
    }
    
    // Clear resolved conflicts
    this.conflicts = this.conflicts.filter(conflict => !conflict.resolved);
  }

  /**
   * Resolve a single conflict
   */
  private async resolveConflict(conflict: SyncConflict): Promise<void> {
    const { resourceType, resourceId, serverData, clientData } = conflict;
    const cacheKey = `${resourceType}_${resourceId}`;
    
    // Apply resolution strategy
    switch (this.conflictResolutionStrategy) {
      case ConflictResolutionStrategy.SERVER_WINS:
        // Use server data
        await CacheService.set(cacheKey, serverData);
        conflict.resolved = true;
        break;
        
      case ConflictResolutionStrategy.CLIENT_WINS:
        // Keep client data and send to server
        await this.apiService.put(
          `/${resourceType}/${resourceId}`,
          clientData
        );
        conflict.resolved = true;
        break;
        
      case ConflictResolutionStrategy.MANUAL:
        // Keep conflict for manual resolution
        // This would typically involve UI interaction
        // For now, we'll default to server wins if manual is set
        await CacheService.set(cacheKey, serverData);
        conflict.resolved = true;
        break;
    }
  }

  /**
   * Update resource timestamps
   */
  private updateResourceTimestamps(): void {
    const now = Date.now();
    
    for (const resource of SYNC_RESOURCES) {
      this.resourceTimestamps[resource] = now;
    }
  }

  /**
   * Get pending conflicts
   */
  public getPendingConflicts(): SyncConflict[] {
    return this.conflicts.filter(conflict => !conflict.resolved);
  }

  /**
   * Manually resolve a conflict
   */
  public async manuallyResolveConflict(
    conflictId: string,
    useServerData: boolean
  ): Promise<void> {
    const conflict = this.conflicts.find(
      c => `${c.resourceType}_${c.resourceId}` === conflictId
    );
    
    if (!conflict) {
      return;
    }
    
    const { resourceType, resourceId, serverData, clientData } = conflict;
    const cacheKey = `${resourceType}_${resourceId}`;
    
    if (useServerData) {
      // Use server data
      await CacheService.set(cacheKey, serverData);
    } else {
      // Use client data and send to server
      await this.apiService.put(
        `/${resourceType}/${resourceId}`,
        clientData
      );
    }
    
    conflict.resolved = true;
  }

  /**
   * Clean up resources
   */
  public cleanup(): void {
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
      this.unsubscribeNetInfo = null;
    }
  }
}