export interface User {
  id: number;
  firstName: string;
  lastName: string;
  profileImage?: string;
  company?: string;
}

export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  timestamp: string;
  isRead: boolean;
  messageType: 'text' | 'image';
  imageUrl?: string;
  localId?: string; // For offline messages
  status?: 'sending' | 'sent' | 'delivered' | 'failed';
}

export interface Conversation {
  id: number;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  title?: string;
  relatedEntityType?: 'trip' | 'shipment' | 'load';
  relatedEntityId?: number;
}