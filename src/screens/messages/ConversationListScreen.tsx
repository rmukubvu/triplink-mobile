import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MessagesStackParamList } from '../../navigation/types';
import { useAppDispatch } from '../../state/hooks/useAppDispatch';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import {
  fetchConversations,
  searchConversations,
  setSearchQuery,
  clearSearchResults,
} from '../../state/slices/messagingSlice';
import { MemoizedOptimizedFlatList } from '../../utils/performance/optimizedList';
import { performanceMonitor } from '../../utils/performance/performanceMonitor';
import {
  Typography,
  ListItem,
  Badge,
  LoadingIndicator,
  ErrorState,
  Divider,
} from '../../components/ui';
import { colors, spacing } from '../../theme/theme';
import { Conversation } from '../../types/messaging';

type NavigationProp = NativeStackNavigationProp<MessagesStackParamList, 'MessagesMain'>;

export const ConversationListScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useAppDispatch();
  const { conversations, loading, error, searchResults, searchQuery } = useAppSelector(
    (state) => state.messaging
  );
  const [refreshing, setRefreshing] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Load conversations on mount
  useEffect(() => {
    performanceMonitor.startMeasure('conversationList-initialLoad');
    dispatch(fetchConversations()).then(() => {
      const duration = performanceMonitor.endMeasure('conversationList-initialLoad');
      if (duration) {
        console.log(`Conversation list loaded in ${duration.toFixed(2)}ms`);
      }
    });
  }, [dispatch]);

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchConversations());
    setRefreshing(false);
  };

  // Handle conversation selection
  const handleSelectConversation = (conversation: Conversation) => {
    navigation.navigate('Conversation', {
      conversationId: conversation.id,
      title: getConversationTitle(conversation),
    });
  };

  // Handle search
  const handleSearch = (text: string) => {
    dispatch(setSearchQuery(text));
    if (text.trim().length > 0) {
      dispatch(searchConversations(text));
    } else {
      dispatch(clearSearchResults());
    }
  };

  // Toggle search mode
  const toggleSearch = () => {
    setIsSearching(!isSearching);
    if (isSearching) {
      dispatch(clearSearchResults());
    }
  };

  // Get conversation title
  const getConversationTitle = (conversation: Conversation): string => {
    if (conversation.title) {
      return conversation.title;
    }
    
    // If no title, use participant names
    return conversation.participants
      .map((p) => `${p.firstName} ${p.lastName}`)
      .join(', ');
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    
    // If today, show time
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    // If this year, show month and day
    if (date.getFullYear() === now.getFullYear()) {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
    
    // Otherwise show date
    return date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Render conversation item
  const renderConversationItem = useCallback(({ item }: { item: Conversation }) => {
    const startTime = performance.now();
    
    const title = getConversationTitle(item);
    const subtitle = item.lastMessage
      ? item.lastMessage.content
      : 'No messages yet';
    const timestamp = item.lastMessage
      ? formatTimestamp(item.lastMessage.timestamp)
      : '';

    const result = (
      <ListItem
        title={title}
        subtitle={subtitle}
        onPress={() => handleSelectConversation(item)}
        rightIcon={
          <View style={styles.rightContent}>
            {timestamp && (
              <Typography variant="caption" color={colors.text.secondary}>
                {timestamp}
              </Typography>
            )}
            {item.unreadCount > 0 && (
              <Badge
                count={item.unreadCount}
                style={styles.badge}
              />
            )}
          </View>
        }
        divider
      />
    );
    
    const endTime = performance.now();
    performanceMonitor.trackComponentRender(`ConversationItem-${item.id}`, endTime - startTime);
    
    return result;
  }, []);

  // Render empty state
  const renderEmptyState = () => {
    if (loading) {
      return <LoadingIndicator style={styles.emptyState} />;
    }

    if (error) {
      return (
        <ErrorState
          message="Failed to load conversations"
          onRetry={() => dispatch(fetchConversations())}
          style={styles.emptyState}
        />
      );
    }

    if (searchQuery && searchResults.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Typography variant="body1" color={colors.text.secondary}>
            No conversations found matching "{searchQuery}"
          </Typography>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <Ionicons
          name="chatbubble-outline"
          size={48}
          color={colors.text.secondary}
        />
        <Typography
          variant="body1"
          color={colors.text.secondary}
          style={styles.emptyText}
        >
          No conversations yet
        </Typography>
      </View>
    );
  };

  // Render header with search
  const renderHeader = () => {
    if (isSearching) {
      return (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations..."
            value={searchQuery}
            onChangeText={handleSearch}
            autoFocus
          />
          <TouchableOpacity onPress={toggleSearch} style={styles.searchButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>
      );
    }

    return null;
  };

  // Determine which data to show
  const dataToShow = searchQuery ? searchResults : conversations;

  return (
    <View style={styles.container}>
      {renderHeader()}
      <MemoizedOptimizedFlatList
        name="ConversationList"
        data={dataToShow}
        renderItem={renderConversationItem}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={renderEmptyState}
        itemHeight={80} // Approximate height of a conversation item
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        contentContainerStyle={
          dataToShow.length === 0 ? styles.fullHeight : undefined
        }
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('NewMessage')}
      >
        <Ionicons name="add" size={24} color={colors.neutral.white} />
      </TouchableOpacity>
      {!isSearching && (
        <TouchableOpacity
          style={styles.searchToggle}
          onPress={toggleSearch}
        >
          <Ionicons name="search" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  emptyText: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
  fullHeight: {
    flexGrow: 1,
  },
  rightContent: {
    alignItems: 'flex-end',
  },
  badge: {
    marginTop: spacing.xs,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.lg,
    right: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary.main,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: colors.neutral.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  searchToggle: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.neutral.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: colors.neutral.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  searchInput: {
    flex: 1,
    height: 40,
    backgroundColor: colors.neutral.light,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  searchButton: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
  },
});

export default ConversationListScreen;