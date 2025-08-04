import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Switch, ActivityIndicator } from 'react-native';
import { Typography } from '../../components/ui/Typography';
import { Divider } from '../../components/ui/Divider';
import { Button } from '../../components/ui/Button';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import { useAppDispatch } from '../../state/hooks/useAppDispatch';
import { fetchNotificationPreferences, updateNotificationPreferences } from '../../state/slices/notificationSlice';
import { NotificationPreferences } from '../../types/notification';

export const NotificationPreferencesScreen = () => {
  const dispatch = useAppDispatch();
  const { preferences, loading, error } = useAppSelector(state => state.notifications);
  const [localPreferences, setLocalPreferences] = useState<NotificationPreferences | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch preferences when component mounts
  useEffect(() => {
    dispatch(fetchNotificationPreferences());
  }, [dispatch]);

  // Update local state when preferences are loaded
  useEffect(() => {
    if (preferences) {
      setLocalPreferences({ ...preferences });
    }
  }, [preferences]);

  // Toggle a preference
  const togglePreference = (key: keyof NotificationPreferences) => {
    if (!localPreferences) return;
    
    const updatedPreferences = {
      ...localPreferences,
      [key]: !localPreferences[key],
    };
    
    setLocalPreferences(updatedPreferences);
    setHasChanges(true);
  };

  // Save changes
  const saveChanges = async () => {
    if (!localPreferences || !hasChanges) return;
    
    await dispatch(updateNotificationPreferences(localPreferences));
    setHasChanges(false);
  };

  // Reset to saved preferences
  const resetChanges = () => {
    if (preferences) {
      setLocalPreferences({ ...preferences });
      setHasChanges(false);
    }
  };

  if (loading && !localPreferences) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0284c7" />
        <Typography variant="body1" style={styles.loadingText}>
          Loading preferences...
        </Typography>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Typography variant="body1" style={styles.errorText}>
          Error loading preferences. Please try again.
        </Typography>
        <Button 
          title="Retry" 
          onPress={() => dispatch(fetchNotificationPreferences())} 
          style={styles.retryButton}
        />
      </View>
    );
  }

  if (!localPreferences) {
    return null;
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Typography variant="h6" style={styles.sectionTitle}>
          Notification Types
        </Typography>
        <Typography variant="body2" style={styles.sectionDescription}>
          Choose which types of notifications you want to receive
        </Typography>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">Trip Status Updates</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Notifications when trip status changes
            </Typography>
          </View>
          <Switch
            value={localPreferences.tripStatusUpdates}
            onValueChange={() => togglePreference('tripStatusUpdates')}
          />
        </View>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">Load Status Updates</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Notifications when load status changes
            </Typography>
          </View>
          <Switch
            value={localPreferences.loadStatusUpdates}
            onValueChange={() => togglePreference('loadStatusUpdates')}
          />
        </View>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">New Messages</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Notifications when you receive new messages
            </Typography>
          </View>
          <Switch
            value={localPreferences.newMessages}
            onValueChange={() => togglePreference('newMessages')}
          />
        </View>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">Delay Alerts</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Notifications when trips or loads are delayed
            </Typography>
          </View>
          <Switch
            value={localPreferences.delayAlerts}
            onValueChange={() => togglePreference('delayAlerts')}
          />
        </View>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">ETA Updates</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Notifications when estimated arrival times change
            </Typography>
          </View>
          <Switch
            value={localPreferences.etaUpdates}
            onValueChange={() => togglePreference('etaUpdates')}
          />
        </View>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">System Notifications</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Important system updates and announcements
            </Typography>
          </View>
          <Switch
            value={localPreferences.systemNotifications}
            onValueChange={() => togglePreference('systemNotifications')}
          />
        </View>
      </View>
      
      <Divider />
      
      <View style={styles.section}>
        <Typography variant="h6" style={styles.sectionTitle}>
          Notification Channels
        </Typography>
        <Typography variant="body2" style={styles.sectionDescription}>
          Choose how you want to receive notifications
        </Typography>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">Push Notifications</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Receive notifications on your device
            </Typography>
          </View>
          <Switch
            value={localPreferences.pushEnabled}
            onValueChange={() => togglePreference('pushEnabled')}
          />
        </View>
        
        <View style={styles.preferenceItem}>
          <View style={styles.preferenceTextContainer}>
            <Typography variant="subtitle1">Email Notifications</Typography>
            <Typography variant="caption" style={styles.preferenceDescription}>
              Receive notifications via email
            </Typography>
          </View>
          <Switch
            value={localPreferences.emailEnabled}
            onValueChange={() => togglePreference('emailEnabled')}
          />
        </View>
      </View>
      
      {hasChanges && (
        <View style={styles.actionButtons}>
          <Button 
            title="Cancel" 
            variant="outlined" 
            onPress={resetChanges} 
            style={styles.cancelButton}
          />
          <Button 
            title="Save Changes" 
            onPress={saveChanges} 
            style={styles.saveButton}
            loading={loading}
          />
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 24,
  },
  errorText: {
    marginBottom: 16,
    textAlign: 'center',
    color: '#ef4444',
  },
  retryButton: {
    minWidth: 120,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  sectionDescription: {
    marginBottom: 16,
    color: '#6b7280',
  },
  preferenceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  preferenceTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  preferenceDescription: {
    color: '#6b7280',
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 24,
  },
  cancelButton: {
    flex: 1,
    marginRight: 8,
  },
  saveButton: {
    flex: 1,
    marginLeft: 8,
  },
});