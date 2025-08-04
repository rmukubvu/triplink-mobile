import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { isOnline } from '../api.service';
import { store } from '../../state/store';
import { 
  addQueuedAction, 
  removeQueuedAction, 
  updateQueuedActionStatus,
  syncProgress
} from '../../state/slices/cacheSlice';

// Storage key for offline queue
const OFFLINE_QUEUE_STORAGE_KEY = 'offline_action_queue';

// Action status enum
export enum ActionStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

// Offline action interface
export interface OfflineAction {
  id: string;
  endpoint: string;
  method: 'POST' | 'PUT' | 'DELETE';
  data: any;
  timestamp: number;
  status: ActionStatus;
  retryCount: number;
  maxRetries: number;
  priority: number; // Higher number = higher priority
}

/**
 * Service for managing offline actions queue
 */
export class OfflineQueueService {
  private static instance: OfflineQueueService;
  private queue: OfflineAction[] = [];
  private isProcessing = false;
  private syncInterval: NodeJS.Timeout | null = null;

  private constructor() {
    // Private constructor for singleton pattern
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): OfflineQueueService {
    if (!OfflineQueueService.instance) {
      OfflineQueueService.instance = new OfflineQueueService();
    }
    return OfflineQueueService.instance;
  }

  /**
   * Initialize the queue service
   */
  public async initialize(): Promise<void> {
    await this.loadQueue();
    this.startSyncInterval();
  }

  /**
   * Load queue from storage
   */
  private async loadQueue(): Promise<void> {
    try {
      const queueData = await AsyncStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
      if (queueData) {
        this.queue = JSON.parse(queueData);
        
        // Update Redux store with loaded actions
        this.queue.forEach(action => {
          if (action.status === ActionStatus.PENDING || action.status === ActionStatus.FAILED) {
            store.dispatch(addQueuedAction(action));
          }
        });
      }
    } catch (error) {
      console.error('Failed to load offline queue:', error);
    }
  }

  /**
   * Save queue to storage
   */
  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
    } catch (error) {
      console.error('Failed to save offline queue:', error);
    }
  }

  /**
   * Add action to queue
   */
  public async addToQueue(
    endpoint: string,
    method: 'POST' | 'PUT' | 'DELETE',
    data: any,
    priority: number = 1,
    maxRetries: number = 3
  ): Promise<string> {
    const action: OfflineAction = {
      id: uuidv4(),
      endpoint,
      method,
      data,
      timestamp: Date.now(),
      status: ActionStatus.PENDING,
      retryCount: 0,
      maxRetries,
      priority,
    };

    this.queue.push(action);
    await this.saveQueue();
    
    // Update Redux store
    store.dispatch(addQueuedAction(action));
    
    // Try to process immediately if online
    this.processQueue();
    
    return action.id;
  }

  /**
   * Remove action from queue
   */
  public async removeFromQueue(actionId: string): Promise<void> {
    const index = this.queue.findIndex(action => action.id === actionId);
    if (index !== -1) {
      this.queue.splice(index, 1);
      await this.saveQueue();
      
      // Update Redux store
      store.dispatch(removeQueuedAction(actionId));
    }
  }

  /**
   * Start sync interval
   */
  private startSyncInterval(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
    
    // Try to process queue every 30 seconds
    this.syncInterval = setInterval(() => {
      this.processQueue();
    }, 30000);
  }

  /**
   * Stop sync interval
   */
  public stopSyncInterval(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Process the queue
   */
  public async processQueue(): Promise<void> {
    // Check if already processing or queue is empty
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }
    
    // Check if online
    const online = await isOnline();
    if (!online) {
      return;
    }
    
    this.isProcessing = true;
    
    try {
      // Sort queue by priority (higher first) and timestamp (older first)
      const sortedQueue = [...this.queue]
        .filter(action => action.status === ActionStatus.PENDING || action.status === ActionStatus.FAILED)
        .sort((a, b) => {
          if (a.priority !== b.priority) {
            return b.priority - a.priority; // Higher priority first
          }
          return a.timestamp - b.timestamp; // Older first
        });
      
      // Calculate total actions for progress tracking
      const totalActions = sortedQueue.length;
      let completedActions = 0;
      
      for (const action of sortedQueue) {
        try {
          // Update status to processing
          action.status = ActionStatus.PROCESSING;
          store.dispatch(updateQueuedActionStatus({ id: action.id, status: ActionStatus.PROCESSING }));
          await this.saveQueue();
          
          // Process the action
          await this.processAction(action);
          
          // Update status to completed
          action.status = ActionStatus.COMPLETED;
          store.dispatch(updateQueuedActionStatus({ id: action.id, status: ActionStatus.COMPLETED }));
          
          // Remove completed action from queue
          await this.removeFromQueue(action.id);
          
          // Update progress
          completedActions++;
          if (totalActions > 0) {
            // Update progress in Redux store (0-30% range for queue processing)
            const progressPercent = Math.floor((completedActions / totalActions) * 30);
            store.dispatch(syncProgress(progressPercent));
          }
        } catch (error) {
          console.error(`Failed to process action ${action.id}:`, error);
          
          // Increment retry count
          action.retryCount++;
          
          // Update status based on retry count
          if (action.retryCount >= action.maxRetries) {
            action.status = ActionStatus.FAILED;
          } else {
            action.status = ActionStatus.PENDING;
          }
          
          store.dispatch(updateQueuedActionStatus({ 
            id: action.id, 
            status: action.status,
            retryCount: action.retryCount
          }));
          
          await this.saveQueue();
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single action
   */
  private async processAction(action: OfflineAction): Promise<void> {
    const { endpoint, method, data } = action;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    // Get auth token if available
    try {
      const authState = store.getState().auth;
      if (authState.token) {
        headers['Authorization'] = `Bearer ${authState.token}`;
      }
    } catch (error) {
      console.error('Failed to get auth token:', error);
    }
    
    const response = await fetch(endpoint, {
      method,
      headers,
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
  }

  /**
   * Get all queued actions
   */
  public getQueuedActions(): OfflineAction[] {
    return this.queue.filter(
      action => action.status === ActionStatus.PENDING || action.status === ActionStatus.FAILED
    );
  }

  /**
   * Get count of pending actions
   */
  public getPendingActionsCount(): number {
    return this.queue.filter(
      action => action.status === ActionStatus.PENDING || action.status === ActionStatus.FAILED
    ).length;
  }

  /**
   * Clear all completed actions
   */
  public async clearCompletedActions(): Promise<void> {
    this.queue = this.queue.filter(
      action => action.status !== ActionStatus.COMPLETED
    );
    await this.saveQueue();
  }

  /**
   * Clear all actions
   */
  public async clearAllActions(): Promise<void> {
    this.queue = [];
    await this.saveQueue();
  }
}