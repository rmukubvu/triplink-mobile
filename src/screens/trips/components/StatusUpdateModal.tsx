import React, { useState } from 'react';
import { 
  Modal, 
  View, 
  StyleSheet, 
  TouchableOpacity, 
  TouchableWithoutFeedback 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../../../components/ui/Typography';
import { Button } from '../../../components/ui/Button';
import { Divider } from '../../../components/ui/Divider';
import { colors, spacing, borderRadius } from '../../../theme/theme';

interface StatusUpdateModalProps {
  visible: boolean;
  onClose: () => void;
  onUpdateStatus: (status: string) => void;
  currentStatus: string;
  isLoading: boolean;
}

export const StatusUpdateModal: React.FC<StatusUpdateModalProps> = ({
  visible,
  onClose,
  onUpdateStatus,
  currentStatus,
  isLoading,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  // Reset selected status when modal closes
  React.useEffect(() => {
    if (!visible) {
      setSelectedStatus(null);
    } else {
      setSelectedStatus(currentStatus);
    }
  }, [visible, currentStatus]);

  const statusOptions = [
    { value: 'SCHEDULED', label: 'Scheduled', icon: 'calendar-outline', color: colors.status.info },
    { value: 'IN_TRANSIT', label: 'In Transit', icon: 'car-outline', color: colors.status.warning },
    { value: 'COMPLETED', label: 'Completed', icon: 'checkmark-circle-outline', color: colors.status.success },
    { value: 'CANCELLED', label: 'Cancelled', icon: 'close-circle-outline', color: colors.status.error },
  ];

  const handleSubmit = () => {
    if (selectedStatus) {
      onUpdateStatus(selectedStatus);
    }
  };

  const isStatusSelected = (status: string) => selectedStatus === status;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Typography variant="h5">Update Trip Status</Typography>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={colors.text.secondary} />
                </TouchableOpacity>
              </View>
              
              <Divider marginVertical="sm" />
              
              <View style={styles.modalContent}>
                <Typography variant="body2" color={colors.text.secondary} style={styles.instructions}>
                  Select a new status for this trip:
                </Typography>
                
                <View style={styles.statusOptions}>
                  {statusOptions.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.statusOption,
                        isStatusSelected(option.value) && styles.selectedOption,
                        { borderColor: isStatusSelected(option.value) ? option.color : colors.neutral.border }
                      ]}
                      onPress={() => setSelectedStatus(option.value)}
                      disabled={isLoading}
                    >
                      <Ionicons 
                        name={option.icon as any} 
                        size={24} 
                        color={option.color} 
                        style={styles.statusIcon} 
                      />
                      <Typography 
                        variant="body2" 
                        weight={isStatusSelected(option.value) ? 'semiBold' : 'regular'}
                      >
                        {option.label}
                      </Typography>
                      {isStatusSelected(option.value) && (
                        <View style={styles.checkmarkContainer}>
                          <Ionicons name="checkmark" size={16} color={colors.primary.main} />
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
                
                {selectedStatus === 'CANCELLED' && (
                  <View style={styles.warningContainer}>
                    <Ionicons name="warning-outline" size={20} color={colors.status.error} />
                    <Typography variant="body2" color={colors.status.error} style={styles.warningText}>
                      Cancelling a trip cannot be undone and will notify all associated parties.
                    </Typography>
                  </View>
                )}
              </View>
              
              <Divider marginVertical="sm" />
              
              <View style={styles.modalFooter}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={onClose}
                  style={styles.footerButton}
                  disabled={isLoading}
                />
                <Button
                  title="Update Status"
                  onPress={handleSubmit}
                  style={styles.footerButton}
                  disabled={!selectedStatus || selectedStatus === currentStatus || isLoading}
                  isLoading={isLoading}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: colors.neutral.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  closeButton: {
    padding: spacing.xs,
  },
  modalContent: {
    padding: spacing.md,
  },
  instructions: {
    marginBottom: spacing.md,
  },
  statusOptions: {
    marginBottom: spacing.md,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
    borderColor: colors.neutral.border,
  },
  selectedOption: {
    backgroundColor: colors.primary.light,
    borderWidth: 2,
  },
  statusIcon: {
    marginRight: spacing.sm,
  },
  checkmarkContainer: {
    marginLeft: 'auto',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.status.errorLight,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  warningText: {
    marginLeft: spacing.xs,
    flex: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: spacing.md,
  },
  footerButton: {
    marginLeft: spacing.sm,
    minWidth: 100,
  },
});