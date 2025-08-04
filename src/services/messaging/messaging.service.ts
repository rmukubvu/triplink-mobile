import { ApiService, isOnline } from '../api.service';
import { Conversation, Message } from '../../types/messaging';
import { v4 as uuidv4 } from 'uuid';
import { OfflineQueueService } from '../offline/offlineQueue.service';
import { API_BASE_URL } from '../../constants/api';
import { store } from '../../state/store';
import { addLocalMessage, updateMessageStatus } from '../../state/slices/messagingSlice';

/**
 * Service for handling messaging functionality
 */
export class MessagingService {
  private static instance: MessagingService;
  private apiService: ApiService;
  private pollingInterval: NodeJS.Timeout | null = null;
  private lastMessageTimestamp: Record<number, string> = {}; // Keyed by conversation ID

  private constructor() {
    this.apiService = new ApiService();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): MessagingService {
    if (!MessagingService.instance) {
      MessagingService.instance = new MessagingService();
    }
    return MessagingService.instance;
  }

  /**
   * Get all conversations for the current user
   */
  async getConversations(): Promise<Conversation[]> {
    try {
      const userId = store.getState().auth.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      return await this.apiService.get<Conversation[]>(`/users/${userId}/conversations`, {
        useCache: true,
        cacheTTL: 5 * 60, // 5 minutes
      });
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
      throw error;
    }
  }

  /**
   * Get a specific conversation by ID
   */
  async getConversation(conversationId: number): Promise<Conversation> {
    try {
      return await this.apiService.get<Conversation>(`/conversations/${conversationId}`, {
        useCache: true,
        cacheTTL: 5 * 60, // 5 minutes
      });
    } catch (error) {
      console.error(`Failed to fetch conversation ${conversationId}:`, error);
      throw error;
    }
  }

  /**
   * Get messages for a conversation
   */
  async getMessages(conversationId: number, page: number = 1, limit: number = 20): Promise<Message[]> {
    try {
      return await this.apiService.get<Message[]>(
        `/conversations/${conversationId}/messages?page=${page}&limit=${limit}`,
        {
          useCache: true,
          cacheTTL: 5 * 60, // 5 minutes
        }
      );
    } catch (error) {
      console.error(`Failed to fetch messages for conversation ${conversationId}:`, error);
      throw error;
    }
  }

  /**
   * Send a text message
   */
  async sendTextMessage(conversationId: number, content: string): Promise<Message> {
    try {
      const userId = store.getState().auth.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      // Create a temporary message with local ID
      const tempMessage: Partial<Message> = {
        localId: uuidv4(),
        conversationId,
        senderId: userId,
        content,
        timestamp: new Date().toISOString(),
        isRead: true,
        messageType: 'text',
        status: 'sending',
      };

      // Send the message
      const endpoint = `${API_BASE_URL}/conversations/${conversationId}/messages`;
      const offlineQueueService = OfflineQueueService.getInstance();
      
      // Add to offline queue (will be processed immediately if online)
      await offlineQueueService.addToQueue(
        endpoint,
        'POST',
        {
          content,
          messageType: 'text',
          localId: tempMessage.localId,
        },
        2 // Higher priority
      );

      // Return the temporary message
      return tempMessage as Message;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  /**
   * Send an image message
   */
  async sendImageMessage(conversationId: number, imageUri: string): Promise<Message> {
    try {
      const userId = store.getState().auth.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      // Create a temporary message with local ID
      const tempMessage: Partial<Message> = {
        localId: uuidv4(),
        conversationId,
        senderId: userId,
        content: 'Image',
        timestamp: new Date().toISOString(),
        isRead: true,
        messageType: 'image',
        imageUrl: imageUri, // Local URI initially
        status: 'sending',
      };

      // TODO: Implement image upload and sending
      // This would require multipart form data handling

      // Return the temporary message
      return tempMessage as Message;
    } catch (error) {
      console.error('Failed to send image message:', error);
      throw error;
    }
  }

  /**
   * Mark messages as read
   */
  async markAsRead(conversationId: number, messageIds: number[]): Promise<void> {
    try {
      await this.apiService.put<void>(`/conversations/${conversationId}/messages/read`, {
        messageIds,
      });
    } catch (error) {
      console.error('Failed to mark messages as read:', error);
      throw error;
    }
  }

  /**
   * Create a new conversation
   */
  async createConversation(participantIds: number[], title?: string): Promise<Conversation> {
    try {
      return await this.apiService.post<Conversation>('/conversations', {
        participantIds,
        title,
      });
    } catch (error) {
      console.error('Failed to create conversation:', error);
      throw error;
    }
  }

  /**
   * Search conversations
   */
  async searchConversations(query: string): Promise<Conversation[]> {
    try {
      const userId = store.getState().auth.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      return await this.apiService.get<Conversation[]>(
        `/users/${userId}/conversations/search?query=${encodeURIComponent(query)}`
      );
    } catch (error) {
      console.error('Failed to search conversations:', error);
      throw error;
    }
  }
} 
 /**
   * Start polling for new messages
   * @param conversationId Conversation ID to poll for
   * @param interval Polling interval in milliseconds (default: 5000)
   */
  startRealtimeUpdates(conversationId: number, interval: number = 5000): void {
    // Store the latest message timestamp for this conversation
    const messages = store.getState().messaging.messages[conversationId] || [];
    if (messages.length > 0) {
      // Find the most recent message
      const latestMessage = [...messages].sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )[0];
      
      this.lastMessageTimestamp[conversationId] = latestMessage.timestamp;
    }
    
    // Clear any existing polling interval
    this.stopRealtimeUpdates();
    
    // Start polling for new messages
    this.pollingInterval = setInterval(async () => {
      try {
        // Only poll if online
        const online = await isOnline();
        if (!online) return;
        
        // Get new messages since last timestamp
        const lastTimestamp = this.lastMessageTimestamp[conversationId];
        if (!lastTimestamp) return;
        
        const newMessages = await this.getNewMessages(conversationId, lastTimestamp);
        
        // If we have new messages, update the store and last timestamp
        if (newMessages.length > 0) {
          // Update last timestamp
          const latestMessage = newMessages[0];
          this.lastMessageTimestamp[conversationId] = latestMessage.timestamp;
          
          // Add each message to the store
          newMessages.forEach(message => {
            store.dispatch(addLocalMessage({ conversationId, message }));
          });
        }
      } catch (error) {
        console.error('Failed to poll for new messages:', error);
      }
    }, interval);
  }
  
  /**
   * Stop polling for new messages
   */
  stopRealtimeUpdates(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }
  
  /**
   * Get new messages since a specific timestamp
   */
  async getNewMessages(conversationId: number, since: string): Promise<Message[]> {
    try {
      return await this.apiService.get<Message[]>(
        `/conversations/${conversationId}/messages/since/${encodeURIComponent(since)}`,
        {
          useCache: false, // Don't cache real-time updates
        }
      );
    } catch (error) {
      console.error(`Failed to fetch new messages for conversation ${conversationId}:`, error);
      return [];
    }
  }
  
  /**
   * Process offline message queue
   * This should be called when the app comes back online
   */
  async processOfflineMessages(): Promise<void> {
    try {
      const offlineQueueService = OfflineQueueService.getInstance();
      await offlineQueueService.processQueue();
    } catch (error) {
      console.error('Failed to process offline messages:', error);
    }
  }
  
  /**
   * Update message status
   */
  updateMessageStatus(conversationId: number, localId: string, status: Message['status'], messageId?: number): void {
    store.dispatch(updateMessageStatus({ conversationId, localId, status, messageId }));
  }