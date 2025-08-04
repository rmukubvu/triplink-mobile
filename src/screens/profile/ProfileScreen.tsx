import React from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen } from '../../components/layout/Screen';
import { Button, Card, Typography, Divider, ListItem } from '../../components/ui/index';
import { useAppDispatch, useAppSelector } from '../../state/hooks/useAppDispatch';
import { logoutUser } from '../../state/slices/authSlice';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../../theme/theme';
import { useSync } from '../../hooks/useSync';
import { SyncProgressIndicator } from '../../components/sync/SyncProgressIndicator';
import { ConflictResolutionStrategy } from '../../services/sync/syncService';

export const ProfileScreen = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { user, isLoading } = useAppSelector(state => state.auth);
  const { 
    isSyncing, 
    syncProgress, 
    lastSyncTimestamp, 
    isOffline, 
    conflicts, 
    startSync,
    setConflictStrategy,
    getConflictStrategy
  } = useSync();

  // Handle logout
  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            dispatch(logoutUser());
          }
        }
      ]
    );
  };

  // Navigate to settings
  const navigateToSettings = (settingName: string) => {
    switch (settingName) {
      case 'biometric':
        navigation.navigate('BiometricSettings');
        break;
      case 'account':
        navigation.navigate('AccountSettings');
        break;
      case 'notifications':
        navigation.navigate('NotificationSettings');
        break;
      case 'privacy':
        navigation.navigate('PrivacySettings');
        break;
      case 'sync':
        navigation.navigate('SyncSettings');
        break;
      case 'data':
        navigation.navigate('DataManagement');
        break;
      case 'performance':
        navigation.navigate('PerformanceMonitor');
        break;
      case 'app':
        navigation.navigate('AppSettings');
        break;
      default:
        break;
    }
  };

  return (
    <Screen scrollable>
      {/* Profile Header */}
      <Card variant="elevated" style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <Typography variant="h2" color={colors.neutral.white}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </Typography>
          </View>
          <View style={styles.profileInfo}>
            <Typography variant="h4" style={styles.userName}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="body2" color={colors.text.secondary}>
              {user?.email}
            </Typography>
            <View style={styles.roleContainer}>
              <Typography 
                variant="caption" 
                color={colors.primary.main}
                style={styles.userRole}
              >
                {user?.role}
              </Typography>
            </View>
          </View>
        </View>
      </Card>

      {/* Settings Section */}
      <Card variant="outlined" style={styles.sectionCard}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Account Settings
        </Typography>
        
        <ListItem
          title="Account Information"
          leftIcon={<Ionicons name="person-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('account')}
        />
        
        <ListItem
          title="Biometric Authentication"
          leftIcon={<Ionicons name="finger-print-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('biometric')}
        />
      </Card>

      <Card variant="outlined" style={styles.sectionCard}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Preferences
        </Typography>
        
        <ListItem
          title="App Settings"
          leftIcon={<Ionicons name="settings-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('app')}
        />
        
        <ListItem
          title="Notification Settings"
          leftIcon={<Ionicons name="notifications-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('notifications')}
        />
        
        <ListItem
          title="Privacy Settings"
          leftIcon={<Ionicons name="shield-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('privacy')}
          divider={false}
        />
      </Card>

      {/* Sync Section */}
      <Card variant="outlined" style={styles.sectionCard}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Data Management
        </Typography>
        
        <ListItem
          title="Data Usage & Storage"
          leftIcon={<Ionicons name="save-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('data')}
        />
        
        <ListItem
          title="Sync Settings"
          leftIcon={<Ionicons name="sync-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('sync')}
          divider={false}
        />
        
        {isSyncing && <SyncProgressIndicator style={{ marginTop: spacing.md }} />}
        
        <View style={styles.syncActions}>
          <Button
            title="Sync Now"
            onPress={() => startSync()}
            disabled={isSyncing || isOffline}
            variant="outline"
            size="small"
            leftIcon={<Ionicons name="sync-outline" size={18} color={colors.primary.main} />}
          />
          {isOffline && (
            <View style={styles.statusContainer}>
              <View style={[styles.statusIndicator, { backgroundColor: colors.error.main }]} />
              <Typography variant="caption" color={colors.error.main}>Offline</Typography>
            </View>
          )}
        </View>
      </Card>

      {/* Developer Tools Section */}
      <Card variant="outlined" style={styles.sectionCard}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Developer Tools
        </Typography>
        
        <ListItem
          title="Performance Monitor"
          leftIcon={<Ionicons name="speedometer-outline" size={24} color={colors.text.primary} />}
          rightIcon={<Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />}
          onPress={() => navigateToSettings('performance')}
          divider={false}
        />
      </Card>

      {/* App Info Section */}
      <Card variant="outlined" style={styles.sectionCard}>
        <Typography variant="h5" style={styles.sectionTitle}>
          App Information
        </Typography>
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Version</Typography>
          <Typography variant="body2" color={colors.text.secondary}>1.0.0</Typography>
        </View>
        
        <Divider />
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Build</Typography>
          <Typography variant="body2" color={colors.text.secondary}>100</Typography>
        </View>
      </Card>

      {/* Logout Button */}
      <Button
        title="Logout"
        onPress={handleLogout}
        variant="outline"
        style={styles.logoutButton}
        isLoading={isLoading}
        fullWidth
        leftIcon={<Ionicons name="log-out-outline" size={20} color={colors.primary.main} />}
      />
      
      <View style={styles.footer}>
        <Typography variant="caption" color={colors.text.secondary} align="center">
          TripLink Mobile App
        </Typography>
        <Typography variant="caption" color={colors.text.secondary} align="center">
          © 2025 TripLink Inc.
        </Typography>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  profileCard: {
    marginBottom: spacing.md,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary.main,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    marginBottom: spacing.xs / 2,
  },
  roleContainer: {
    marginTop: spacing.xs,
  },
  userRole: {
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  sectionCard: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  syncActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.sm,
  },
  logoutButton: {
    marginVertical: spacing.md,
  },
  footer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
});

export default ProfileScreen;