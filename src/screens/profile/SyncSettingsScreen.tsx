import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Screen } from '../../components/layout/Screen';
import { Button, Card, Typography, Divider, ListItem } from '../../components/ui/index';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../../theme/theme';
import { useSync } from '../../hooks/useSync';
import { SyncProgressIndicator } from '../../components/sync/SyncProgressIndicator';
import { ConflictResolutionStrategy } from '../../services/sync/syncService';
import { useAppDispatch } from '../../state/hooks/useAppDispatch';
import { clearCacheThunk } from '../../state/slices/cacheSlice';
import { RadioButton } from 'react-native-paper';

export const SyncSettingsScreen = () => {
  const dispatch = useAppDispatch();
  const { 
    isSyncing, 
    syncProgress, 
    lastSyncTimestamp, 
    isOffline, 
    conflicts, 
    startSync,
    setConflictStrategy,
    getConflictStrategy,
    resolveConflict
  } = useSync();
  
  const [selectedStrategy, setSelectedStrategy] = useState<ConflictResolutionStrategy>(
    ConflictResolutionStrategy.SERVER_WINS
  );
  
  // Load current strategy on mount
  useEffect(() => {
    const loadStrategy = async () => {
      const currentStrategy = getConflictStrategy();
      setSelectedStrategy(currentStrategy);
    };
    
    loadStrategy();
  }, []);
  
  // Handle strategy change
  const handleStrategyChange = async (strategy: ConflictResolutionStrategy) => {
    setSelectedStrategy(strategy);
    await setConflictStrategy(strategy);
  };
  
  // Handle clear cache
  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'Are you sure you want to clear all cached data? This will not affect your offline queued actions.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            dispatch(clearCacheThunk());
          }
        }
      ]
    );
  };
  
  // Format date for display
  const formatDate = (timestamp: number | null) => {
    if (!timestamp) return 'Never';
    return new Date(timestamp).toLocaleString();
  };
  
  return (
    <Screen scrollable>
      <Typography variant="h4" style={styles.screenTitle}>
        Sync Settings
      </Typography>
      
      {/* Sync Status */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Sync Status
        </Typography>
        
        {isSyncing && <SyncProgressIndicator />}
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Last Sync</Typography>
          <Typography variant="body2" color={colors.text.secondary}>
            {formatDate(lastSyncTimestamp)}
          </Typography>
        </View>
        
        <Divider />
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Network Status</Typography>
          <View style={styles.statusContainer}>
            <View 
              style={[
                styles.statusIndicator, 
                { backgroundColor: isOffline ? colors.error.main : colors.success.main }
              ]} 
            />
            <Typography 
              variant="body2" 
              color={isOffline ? colors.error.main : colors.success.main}
            >
              {isOffline ? 'Offline' : 'Online'}
            </Typography>
          </View>
        </View>
        
        <Divider />
        
        <View style={styles.infoItem}>
          <Typography variant="body1">Pending Conflicts</Typography>
          <Typography 
            variant="body2" 
            color={conflicts.length > 0 ? colors.warning.main : colors.text.secondary}
          >
            {conflicts.length}
          </Typography>
        </View>
        
        <View style={styles.actionButtons}>
          <Button
            title="Sync Now"
            onPress={() => startSync()}
            disabled={isSyncing || isOffline}
            variant="contained"
            leftIcon={<Ionicons name="sync-outline" size={18} color={colors.neutral.white} />}
          />
        </View>
      </Card>
      
      {/* Conflict Resolution */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Conflict Resolution
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Choose how to resolve conflicts when both local and server data have changed.
        </Typography>
        
        <RadioButton.Group 
          onValueChange={value => handleStrategyChange(value as ConflictResolutionStrategy)} 
          value={selectedStrategy}
        >
          <View style={styles.radioItem}>
            <RadioButton.Android 
              value={ConflictResolutionStrategy.SERVER_WINS} 
              color={colors.primary.main} 
            />
            <View style={styles.radioLabel}>
              <Typography variant="body1">Server Wins</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Always use server data when conflicts occur
              </Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <RadioButton.Android 
              value={ConflictResolutionStrategy.CLIENT_WINS} 
              color={colors.primary.main} 
            />
            <View style={styles.radioLabel}>
              <Typography variant="body1">Local Wins</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Always use your local changes when conflicts occur
              </Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <RadioButton.Android 
              value={ConflictResolutionStrategy.MANUAL} 
              color={colors.primary.main} 
            />
            <View style={styles.radioLabel}>
              <Typography variant="body1">Ask Me</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Prompt for each conflict (not yet implemented)
              </Typography>
            </View>
          </View>
        </RadioButton.Group>
      </Card>
      
      {/* Cache Management */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Cache Management
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Manage locally cached data and offline actions.
        </Typography>
        
        <View style={styles.actionButtons}>
          <Button
            title="Clear Cache"
            onPress={handleClearCache}
            variant="outline"
            leftIcon={<Ionicons name="trash-outline" size={18} color={colors.primary.main} />}
          />
        </View>
      </Card>
      
      {/* Conflicts Section - Only show if there are conflicts */}
      {conflicts.length > 0 && (
        <Card variant="outlined" style={styles.card}>
          <Typography variant="h5" style={styles.sectionTitle}>
            Pending Conflicts ({conflicts.length})
          </Typography>
          
          <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
            The following items have conflicts between local and server data.
          </Typography>
          
          {conflicts.map((conflict, index) => (
            <View key={`${conflict.resourceType}_${conflict.resourceId}`}>
              {index > 0 && <Divider />}
              <View style={styles.conflictItem}>
                <View>
                  <Typography variant="subtitle1">
                    {conflict.resourceType.charAt(0).toUpperCase() + conflict.resourceType.slice(1)} #{conflict.resourceId}
                  </Typography>
                  <Typography variant="caption" color={colors.text.secondary}>
                    Modified locally and on server
                  </Typography>
                </View>
                <View style={styles.conflictActions}>
                  <Button
                    title="Use Server"
                    onPress={() => resolveConflict(`${conflict.resourceType}_${conflict.resourceId}`, true)}
                    variant="text"
                    size="small"
                  />
                  <Button
                    title="Use Local"
                    onPress={() => resolveConflict(`${conflict.resourceType}_${conflict.resourceId}`, false)}
                    variant="text"
                    size="small"
                  />
                </View>
              </View>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenTitle: {
    marginBottom: spacing.md,
  },
  card: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  description: {
    marginBottom: spacing.md,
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
  actionButtons: {
    marginTop: spacing.md,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  radioLabel: {
    marginLeft: spacing.xs,
    flex: 1,
  },
  conflictItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  conflictActions: {
    flexDirection: 'row',
  },
});

export default SyncSettingsScreen;