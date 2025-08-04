import React from 'react';
import { View, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import { Typography } from '../ui/Typography';
import { ProgressBar } from 'react-native-paper';
import { theme } from '../../theme/theme';

interface SyncProgressIndicatorProps {
  showModal?: boolean;
}

/**
 * Component to display sync progress
 */
export const SyncProgressIndicator: React.FC<SyncProgressIndicatorProps> = ({ 
  showModal = false 
}) => {
  const { isSyncing, syncProgress } = useAppSelector(state => state.cache);
  
  // If not syncing, don't render anything
  if (!isSyncing) {
    return null;
  }
  
  // Format progress as percentage
  const progressPercent = Math.min(Math.max(syncProgress, 0), 100);
  const progressText = `${Math.round(progressPercent)}%`;
  
  // Inline progress bar
  const inlineIndicator = (
    <View style={styles.inlineContainer}>
      <ProgressBar
        progress={progressPercent / 100}
        color={theme.colors.primary}
        style={styles.progressBar}
      />
      <Typography variant="caption" style={styles.progressText}>
        {progressText}
      </Typography>
    </View>
  );
  
  // Modal progress indicator
  const modalIndicator = (
    <Modal
      transparent
      animationType="fade"
      visible={isSyncing}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Typography variant="subtitle1" style={styles.modalTitle}>
            Syncing Data
          </Typography>
          <ProgressBar
            progress={progressPercent / 100}
            color={theme.colors.primary}
            style={styles.modalProgressBar}
          />
          <Typography variant="caption" style={styles.progressText}>
            {progressText}
          </Typography>
        </View>
      </View>
    </Modal>
  );
  
  return showModal ? modalIndicator : inlineIndicator;
};

const styles = StyleSheet.create({
  inlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressText: {
    marginLeft: 8,
    minWidth: 40,
    textAlign: 'right',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    marginTop: 16,
    marginBottom: 24,
  },
  modalProgressBar: {
    width: '100%',
    height: 8,
    borderRadius: 4,
  },
});