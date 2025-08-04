import React, { useEffect, useState, useRef, useCallback, memo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MessagesStackParamList } from '../../navigation/types';
import { useAppDispatch } from '../../state/hooks/useAppDispatch';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import {
  fetchMessages,
  sendMessage,
  addLocalMessage,
  setActiveConversation,
} from '../../state/slices/messagingSlice';
import { Typography, Divider, ErrorState } from '../../components/ui';
import MessageInput from '../../components/messaging/MessageInput';
import { colors, spacing, borderRadius } from '../../theme/theme';
import { Message } from '../../types/messaging';
import { isOnline } from '../../services/api.service';
import { MessagingService } from '../../services/messaging/messaging.service';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { MemoizedOptimizedFlatList, createMemoizedListItem } from '../../utils/performance/optimizedList';
import { performanceMonitor } from '../../utils/performance/performanceMonitor';

type ConversationScreenRouteProp = RouteProp<MessagesStackParamList, 'Conversation'>;
type ConversationScreenNavigationProp = NativeStackNavigationProp<MessagesStackParamList, 'Conversation'>;

export const ConversationScreen: React.FC = () => {
  const route = useRoute<ConversationScreenRouteProp>();
  const navigation = useNavigation<ConversationScreenNavigationProp>();
  const { conversationId } = route.params;
  const dispatch = useAppDispatch();
  const flatListRef = useRef<FlatList>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);

  // Get data from Redux store
  const { messages, loading, error } = useAppSelector((state) => state.messaging);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const isOffline = useAppSelector((state) => state.cache.isOffline);
  
  // Get conversation messages
  const conversationMessages = messages[conversationId] || [];

  // Set active conversation on mount and clear on unmount
  useEffect(() => {
    dispatch(setActiveConversation(conversationId));
    
    // Start real-time updates
    const messagingService = MessagingService.getInstance();
    messagingService.startRealtimeUpdates(conversationId);
    
    return () => {
      dispatch(setActiveConversation(null));
      messagingService.stopRealtimeUpdates();
    };
  }, [dispatch, conversationId]);

  // Load initial messages
  useEffect(() => {
    dispatch(fetchMessages(conversationId));
  }, [dispatch, conversationId]);

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchMessages(conversationId));
    setRefreshing(false);
  };

  // Handle load more messages
  const handleLoadMore = async () => {
    if (loadingMore || !hasMoreMessages) return;
    
    setLoadingMore(true);
    const nextPage = page + 1;
    
    try {
      // TODO: Implement pagination in the fetchMessages thunk
      // For now, we'll just simulate it
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // If we get fewer messages than the limit, we've reached the end
      if (conversationMessages.length < 20) {
        setHasMoreMessages(false);
      }
      
      setPage(nextPage);
    } catch (error) {
      console.error('Failed to load more messages:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  // Handle send message
  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;
    
    try {
      // Check if online
      const online = await isOnline();
      
      if (online) {
        // Send message through API
        dispatch(sendMessage({ conversationId, content: text }));
      } else {
        // Create local message and queue for sending
        const tempMessage: Message = {
          id: -1, // Temporary ID
          conversationId,
          senderId: userId || -1,
          content: text,
          timestamp: new Date().toISOString(),
          isRead: true,
          messageType: 'text',
          localId: `local-${Date.now()}`,
          status: 'sending',
        };
        
        dispatch(addLocalMessage({ conversationId, message: tempMessage }));
      }
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      }, 100);
    } catch (error) {
      console.error('Failed to send message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };

  // Handle send image
  const handleSendImage = async () => {
    try {
      // Request permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant camera roll permissions to send images.'
        );
        return;
      }
      
      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const imageUri = result.assets[0].uri;
        
        // TODO: Implement image upload and sending
        // For now, just create a local message
        const tempMessage: Message = {
          id: -1, // Temporary ID
          conversationId,
          senderId: userId || -1,
          content: 'Image',
          timestamp: new Date().toISOString(),
          isRead: true,
          messageType: 'image',
          imageUrl: imageUri,
          localId: `local-${Date.now()}`,
          status: 'sending',
        };
        
        dispatch(addLocalMessage({ conversationId, message: tempMessage }));
        
        // Scroll to bottom
        setTimeout(() => {
          flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
        }, 100);
      }
    } catch (error) {
      console.error('Failed to send image:', error);
      Alert.alert('Error', 'Failed to send image. Please try again.');
    }
  };

  // Format timestamp
  const formatMessageTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Format date for date separators
  const formatMessageDate = (timestamp: string): string => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  // Check if message is from current user
  const isCurrentUser = (senderId: number): boolean => {
    return senderId === userId;
  };

  // Render message status indicator
  const renderMessageStatus = (message: Message) => {
    if (!message.status || message.status === 'delivered') {
      return null;
    }
    
    let icon = 'checkmark';
    let color = colors.status.success;
    
    switch (message.status) {
      case 'sending':
        icon = 'time-outline';
        color = colors.text.secondary;
        break;
      case 'sent':
        icon = 'checkmark-outline';
        color = colors.status.success;
        break;
      case 'failed':
        icon = 'alert-circle-outline';
        color = colors.status.error;
        break;
    }
    
    return (
      <Ionicons
        name={icon}
        size={14}
        color={color}
        style={styles.messageStatus}
      />
    );
  };

  // Message item component
  const MessageItem = memo(({ item, index, messages }: { item: Message; index: number; messages: Message[] }) => {
    const isUser = isCurrentUser(item.senderId);
    const showDateSeparator =
      index === messages.length - 1 ||
      new Date(item.timestamp).toDateString() !==
        new Date(messages[index + 1].timestamp).toDateString();
    
    return (
      <>
        <View
          style={[
            styles.messageContainer,
            isUser ? styles.userMessageContainer : styles.otherMessageContainer,
          ]}
        >
          <View
            style={[
              styles.messageBubble,
              isUser ? styles.userMessageBubble : styles.otherMessageBubble,
            ]}
          >
            {item.messageType === 'text' ? (
              <Typography
                variant="body2"
                style={[
                  styles.messageText,
                  isUser ? styles.userMessageText : styles.otherMessageText,
                ]}
              >
                {item.content}
              </Typography>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  // TODO: Implement image preview
                  Alert.alert('Image Preview', 'Image preview not implemented yet');
                }}
              >
                <Image
                  source={{ uri: item.imageUrl }}
                  style={styles.messageImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            )}
            <View style={styles.messageFooter}>
              <Typography
                variant="caption"
                color={isUser ? 'rgba(255, 255, 255, 0.7)' : colors.text.secondary}
                style={styles.messageTime}
              >
                {formatMessageTime(item.timestamp)}
              </Typography>
              {isUser && renderMessageStatus(item)}
            </View>
          </View>
        </View>
        {showDateSeparator && (
          <View style={styles.dateSeparator}>
            <Typography variant="caption" color={colors.text.secondary}>
              {formatMessageDate(item.timestamp)}
            </Typography>
          </View>
        )}
      </>
    );
  });
  
  // Memoized render function for message items
  const renderMessageItem = useCallback(({ item, index }: { item: Message; index: number }) => {
    return (
      <MessageItem 
        item={item} 
        index={index} 
        messages={conversationMessages} 
      />
    );
  }, [conversationMessages]);

  // Render loading indicator
  const renderFooter = () => {
    if (!loadingMore) return null;
    
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={colors.primary.main} />
      </View>
    );
  };

  // Render empty state
  const renderEmptyState = () => {
    if (loading) {
      return (
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={colors.primary.main} />
        </View>
      );
    }

    if (error) {
      return (
        <ErrorState
          message="Failed to load messages"
          onRetry={() => dispatch(fetchMessages(conversationId))}
          style={styles.emptyState}
        />
      );
    }

    return (
      <View style={styles.emptyState}>
        <Ionicons
          name="chatbubble-ellipses-outline"
          size={48}
          color={colors.text.secondary}
        />
        <Typography
          variant="body1"
          color={colors.text.secondary}
          style={styles.emptyText}
        >
          No messages yet
        </Typography>
        <Typography variant="caption" color={colors.text.secondary}>
          Start the conversation by sending a message
        </Typography>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {isOffline && (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline" size={16} color={colors.neutral.white} />
          <Typography
            variant="caption"
            color={colors.neutral.white}
            style={styles.offlineText}
          >
            You're offline. Messages will be sent when you're back online.
          </Typography>
        </View>
      )}
      <MemoizedOptimizedFlatList
        ref={flatListRef}
        name="ConversationMessages"
        data={conversationMessages}
        renderItem={renderMessageItem}
        keyExtractor={(item) => (item.id > 0 ? item.id.toString() : item.localId || '')}
        contentContainerStyle={styles.messageList}
        inverted
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={renderFooter}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        initialNumToRender={15}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />
      <Divider />
      <MessageInput
        onSendMessage={handleSendMessage}
        onSendImage={handleSendImage}
        disabled={loading}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  messageList: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  messageContainer: {
    marginVertical: spacing.xs,
    flexDirection: 'row',
  },
  userMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: borderRadius.lg,
    padding: spacing.sm,
    paddingBottom: spacing.xs,
  },
  userMessageBubble: {
    backgroundColor: colors.primary.main,
    borderBottomRightRadius: spacing.xs,
  },
  otherMessageBubble: {
    backgroundColor: colors.neutral.white,
    borderBottomLeftRadius: spacing.xs,
  },
  messageText: {
    marginBottom: spacing.xs,
  },
  userMessageText: {
    color: colors.neutral.white,
  },
  otherMessageText: {
    color: colors.text.primary,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  messageTime: {
    fontSize: 10,
  },
  messageStatus: {
    marginLeft: spacing.xs,
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xs,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  emptyText: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  loadingMore: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  offlineBanner: {
    backgroundColor: colors.status.warning,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineText: {
    marginLeft: spacing.xs,
  },
});

export default ConversationScreen;