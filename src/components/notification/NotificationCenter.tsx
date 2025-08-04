import React, { useEffect } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import { useAppDispatch } from '../../state/hooks/useAppDispatch';
import { fetchNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '../../state/slices/notificationSlice';
import { Notification, NotificationType } from '../../types/notification';
import { Button, Card, Divider, Badge } from '../ui';
import { Typography } from '../ui/Typography';
import { formatDistanceToNow } from 'date-fns';

interface NotificationCenterProps {
  onClose?: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ onClose }) => {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { notifications, unreadCount, loading } = useAppSelector(state => state.notifications);

  useEffect(() => {
    // Fetch notifications when component mounts
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleNotificationPress = (notification: Notification) => {
    // Mark notification as read
    if (!notification.isRead) {
      dispatch(markNotificationAsRead(notification.id));
    }

    // Navigate based on notification type
    navigateBasedOnNotificationType(notification);
    
    // Close notification center if callback provided
    if (onClose) {
      onClose();
    }
  };

  const handleMarkAllAsRead = () => {
    dispatch(markAllNotificationsAsRead());
  };

  const navigateBasedOnNotificationType = (notification: Notification) => {
    switch (notification.type) {
      case NotificationType.TRIP_STATUS_CHANGE:
        // @ts-ignore - Navigation typing
        navigation.navigate('Trips', {
          screen: 'TripDetail',
          params: { tripId: notification.relatedEntityId }
        });
        break;
        
      case NotificationType.LOAD_STATUS_CHANGE:
        // @ts-ignore - Navigation typing
        navigation.navigate('Tracking', {
          screen: 'ShipmentDetail',
          params: { shipmentId: notification.relatedEntityId }
        });
        break;
        
      case NotificationType.NEW_MESSAGE:
        // @ts-ignore - Navigation typing
        navigation.navigate('Messages', {
          screen: 'Conversation',
          params: { conversationId: notification.relatedEntityId }
        });
        break;
        
      case NotificationType.DELAY_ALERT:
      case NotificationType.ETA_UPDATE:
        if (notification.relatedEntityType === 'trip') {
          // @ts-ignore - Navigation typing
          navigation.navigate('Trips', {
            screen: 'TripDetail',
            params: { tripId: notification.relatedEntityId }
          });
        } else {
          // @ts-ignore - Navigation typing
          navigation.navigate('Tracking', {
            screen: 'ShipmentDetail',
            params: { shipmentId: notification.relatedEntityId }
          });
        }
        break;
        
      case NotificationType.SYSTEM_NOTIFICATION:
        // System notifications might not need navigation
        break;
        
      default:
        console.log('No navigation defined for notification type:', notification.type);
    }
  };

  const renderNotificationItem = ({ item }: { item: Notification }) => {
    const timeAgo = formatDistanceToNow(new Date(item.createdAt), { addSuffix: true });
    
    return (
      <TouchableOpacity onPress={() => handleNotificationPress(item)}>
        <Card style={[styles.notificationCard, !item.isRead && styles.unreadCard]}>
          <View style={styles.notificationHeader}>
            <Typography variant="subtitle1" style={styles.notificationTitle}>
              {item.title}
            </Typography>
            {!item.isRead && <Badge label="" style={styles.unreadBadge} />}
          </View>
          <Typography variant="body2" style={styles.notificationMessage}>
            {item.message}
          </Typography>
          <Typography variant="caption" style={styles.notificationTime}>
            {timeAgo}
          </Typography>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Typography variant="h6">Notifications</Typography>
        {unreadCount > 0 && (
          <Button 
            title="Mark all as read" 
            variant="text" 
            onPress={handleMarkAllAsRead} 
            style={styles.markReadButton}
          />
        )}
      </View>
      
      <Divider />
      
      {notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Typography variant="body1">No notifications</Typography>
        </View>
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshing={loading}
          onRefresh={() => dispatch(fetchNotifications())}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  markReadButton: {
    marginLeft: 8,
  },
  listContent: {
    padding: 16,
  },
  notificationCard: {
    marginBottom: 8,
    padding: 12,
  },
  unreadCard: {
    backgroundColor: '#f0f9ff',
    borderLeftWidth: 3,
    borderLeftColor: '#0284c7',
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  notificationTitle: {
    fontWeight: '600',
    flex: 1,
  },
  notificationMessage: {
    marginBottom: 8,
  },
  notificationTime: {
    color: '#6b7280',
    textAlign: 'right',
  },
  unreadBadge: {
    backgroundColor: '#0284c7',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
});