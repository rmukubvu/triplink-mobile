import React from 'react';
import { View, StyleSheet } from 'react-native';
import { NotificationCenter } from '../../components/notification/NotificationCenter';
import { useNavigation } from '@react-navigation/native';
import { Typography } from '../../components/ui/Typography';
import { Button } from '../../components/ui/Button';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import { useAppDispatch } from '../../state/hooks/useAppDispatch';
import { clearNotifications } from '../../state/slices/notificationSlice';

export const NotificationsScreen = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { notifications } = useAppSelector(state => state.notifications);

  const handleClearAll = () => {
    dispatch(clearNotifications());
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Typography variant="h6">Notifications</Typography>
        {notifications.length > 0 && (
          <Button
            title="Clear All"
            variant="text"
            onPress={handleClearAll}
          />
        )}
      </View>
      <NotificationCenter />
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
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
});