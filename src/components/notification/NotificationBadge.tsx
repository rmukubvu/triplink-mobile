import React, { useEffect } from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Badge } from '../ui/Badge';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import { useAppDispatch } from '../../state/hooks/useAppDispatch';
import { fetchNotifications } from '../../state/slices/notificationSlice';
import { Ionicons } from '@expo/vector-icons';

interface NotificationBadgeProps {
  color?: string;
  size?: number;
}

export const NotificationBadge: React.FC<NotificationBadgeProps> = ({
  color = '#000',
  size = 24,
}) => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { unreadCount } = useAppSelector(state => state.notifications);

  useEffect(() => {
    // Fetch notifications when component mounts
    dispatch(fetchNotifications());
    
    // Set up interval to periodically check for new notifications
    const interval = setInterval(() => {
      dispatch(fetchNotifications());
    }, 60000); // Check every minute
    
    return () => clearInterval(interval);
  }, [dispatch]);

  const handlePress = () => {
    // @ts-ignore - Navigation typing
    navigation.navigate('Profile', {
      screen: 'Notifications',
    });
  };

  return (
    <TouchableOpacity onPress={handlePress} style={styles.container}>
      <Ionicons name="notifications-outline" size={size} color={color} />
      {unreadCount > 0 && (
        <Badge
          label={unreadCount > 99 ? '99+' : unreadCount.toString()}
          style={styles.badge}
          textStyle={styles.badgeText}
        />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 8,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#ef4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
});