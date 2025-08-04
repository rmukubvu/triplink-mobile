import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing } from '../../theme/theme';
import { Typography } from './Typography';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  onRetry?: () => void; // Added for backward compatibility
  style?: ViewStyle;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message,
  icon,
  actionLabel = 'Try Again',
  onAction,
  onRetry, // Added for backward compatibility
  style,
}) => {
  // Use onRetry as fallback for onAction for backward compatibility
  const handleAction = onAction || onRetry;
  return (
    <View style={[styles.container, style]}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Typography variant="h5" style={styles.title}>
        {title}
      </Typography>
      <Typography
        variant="body2"
        color={colors.text.secondary}
        align="center"
        style={styles.message}
      >
        {message}
      </Typography>
      {handleAction && (
        <Button
          title={actionLabel}
          onPress={handleAction}
          variant="primary"
          style={styles.button}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginBottom: spacing.md,
  },
  title: {
    marginBottom: spacing.sm,
  },
  message: {
    marginBottom: spacing.lg,
  },
  button: {
    minWidth: 120,
  },
});