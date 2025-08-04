import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Conversation, Message } from '../../types/messaging';
import { MessagingService } from '../../services/messaging/messaging.service';

interface MessagingState {
  conversations: Conversation[];
  activeConversationId: number | null;
  messages: Record<number, Message[]>; // Keyed by conversation ID
  loading: boolean;
  error: string | null;
  searchResults: Conversation[];
  searchQuery: string;
}

const initialState: MessagingState = {
  conversations: [],
  activeConversationId: null,
  messages: {},
  loading: false,
  error: null,
  searchResults: [],
  searchQuery: '',
};

// Async thunks
export const fetchConversations = createAsyncThunk(
  'messaging/fetchConversations',
  async (_, { rejectWithValue }) => {
    try {
      const messagingService = MessagingService.getInstance();
      return await messagingService.getConversations();
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  }
);

export const fetchMessages = createAsyncThunk(
  'messaging/fetchMessages',
  async (conversationId: number, { rejectWithValue }) => {
    try {
      const messagingService = MessagingService.getInstance();
      const messages = await messagingService.getMessages(conversationId);
      return { conversationId, messages };
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  }
);

export const sendMessage = createAsyncThunk(
  'messaging/sendMessage',
  async ({ conversationId, content }: { conversationId: number; content: string }, { rejectWithValue }) => {
    try {
      const messagingService = MessagingService.getInstance();
      const message = await messagingService.sendTextMessage(conversationId, content);
      return { conversationId, message };
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  }
);

export const searchConversations = createAsyncThunk(
  'messaging/searchConversations',
  async (query: string, { rejectWithValue }) => {
    try {
      const messagingService = MessagingService.getInstance();
      return await messagingService.searchConversations(query);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  }
);

const messagingSlice = createSlice({
  name: 'messaging',
  initialState,
  reducers: {
    setActiveConversation(state, action: PayloadAction<number | null>) {
      state.activeConversationId = action.payload;
    },
    addLocalMessage(state, action: PayloadAction<{ conversationId: number; message: Message }>) {
      const { conversationId, message } = action.payload;
      
      // Add message to conversation messages
      if (!state.messages[conversationId]) {
        state.messages[conversationId] = [];
      }
      state.messages[conversationId].unshift(message);
      
      // Update last message in conversation
      const conversationIndex = state.conversations.findIndex(c => c.id === conversationId);
      if (conversationIndex !== -1) {
        state.conversations[conversationIndex].lastMessage = message;
      }
    },
    updateMessageStatus(
      state,
      action: PayloadAction<{ conversationId: number; localId: string; status: Message['status']; messageId?: number }>
    ) {
      const { conversationId, localId, status, messageId } = action.payload;
      
      // Update message status
      if (state.messages[conversationId]) {
        const messageIndex = state.messages[conversationId].findIndex(m => m.localId === localId);
        if (messageIndex !== -1) {
          state.messages[conversationId][messageIndex].status = status;
          
          // If we have a server-assigned ID, update it
          if (messageId) {
            state.messages[conversationId][messageIndex].id = messageId;
          }
        }
      }
    },
    clearSearchResults(state) {
      state.searchResults = [];
      state.searchQuery = '';
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch conversations
      .addCase(fetchConversations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.loading = false;
        state.conversations = action.payload;
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      
      // Fetch messages
      .addCase(fetchMessages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loading = false;
        const { conversationId, messages } = action.payload;
        state.messages[conversationId] = messages;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      
      // Send message
      .addCase(sendMessage.fulfilled, (state, action) => {
        const { conversationId, message } = action.payload;
        
        // Update message status if it exists
        if (message.localId && state.messages[conversationId]) {
          const messageIndex = state.messages[conversationId].findIndex(m => m.localId === message.localId);
          if (messageIndex !== -1) {
            state.messages[conversationId][messageIndex] = {
              ...state.messages[conversationId][messageIndex],
              ...message,
              status: 'sent',
            };
          }
        }
      })
      
      // Search conversations
      .addCase(searchConversations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(searchConversations.fulfilled, (state, action) => {
        state.loading = false;
        state.searchResults = action.payload;
      })
      .addCase(searchConversations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setActiveConversation,
  addLocalMessage,
  updateMessageStatus,
  clearSearchResults,
  setSearchQuery,
} = messagingSlice.actions;

export default messagingSlice.reducer;