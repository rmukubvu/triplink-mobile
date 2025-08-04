import React from 'react';
import { View, Modal, StyleSheet, Image, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../ui/Typography';
import { Button } from '../ui/Button';
import { colors, spacing, borderRadius } from '../../theme/theme';

interface LocationPermissionModalProps {
  visible: boolean;
  onRequestPermission: () => void;
  onCancel: () => void;
  permissionType: 'foreground' | 'background';
}

const LocationPermissionModal: React.FC<LocationPermissionModalProps> = ({
  visible,
  onRequestPermission,
  onCancel,
  permissionType,
}) => {
  const openSettings = () => {
    Linking.openSettings();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.iconContainer}>
            <Ionicons name="location" size={48} color={colors.primary.main} />
          </View>

          <Typography variant="h5" style={styles.title}>
            {permissionType === 'foreground'
              ? 'Location Access'
              : 'Background Location Access'}
          </Typography>

          <Typography variant="body1" style={styles.description}>
            {permissionType === 'foreground'
              ? 'TripLink needs access to your location to track your trips and provide accurate ETA information to shippers.'
              : 'TripLink needs to access your location in the background to continue tracking your trips even when the app is not open.'}
          </Typography>

          <View style={styles.benefitsContainer}>
            <Typography variant="h6" style={styles.benefitsTitle}>
              This allows us to:
            </Typography>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.status.success} />
              <Typography variant="body2" style={styles.benefitText}>
                Provide accurate ETA information
              </Typography>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.status.success} />
              <Typography variant="body2" style={styles.benefitText}>
                Automatically update trip status at key milestones
              </Typography>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="checkmark-circle" size={20} color={colors.status.success} />
              <Typography variant="body2" style={styles.benefitText}>
                Keep shippers informed of your progress
              </Typography>
            </View>
          </View>

          <Typography variant="caption" style={styles.privacyNote}>
            Your location data is only shared with authorized parties involved in your trips.
            You can stop tracking at any time.
          </Typography>

          <View style={styles.buttonContainer}>
            <Button
              title="Allow Location Access"
              onPress={onRequestPermission}
              style={styles.allowButton}
            />
            <Button
              title="Not Now"
              variant="outline"
              onPress={onCancel}
              style={styles.cancelButton}
            />
            {Platform.OS === 'ios' && (
              <Button
                title="Open Settings"
                variant="text"
                onPress={openSettings}
                style={styles.settingsButton}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  modalContent: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  benefitsContainer: {
    alignSelf: 'stretch',
    marginBottom: spacing.md,
  },
  benefitsTitle: {
    marginBottom: spacing.xs,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  benefitText: {
    marginLeft: spacing.xs,
  },
  privacyNote: {
    textAlign: 'center',
    marginBottom: spacing.md,
    color: colors.text.secondary,
  },
  buttonContainer: {
    width: '100%',
  },
  allowButton: {
    marginBottom: spacing.sm,
  },
  cancelButton: {
    marginBottom: spacing.sm,
  },
  settingsButton: {},
});

export default LocationPermissionModal;