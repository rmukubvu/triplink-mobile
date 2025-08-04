import React from 'react';
import { View, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme/theme';
import { Typography } from './Typography';

interface BadgeProps {
  label?: string;
  count?: number;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  count,
  variant = 'default',
  size = 'medium',
  style,
  textStyle,
}) => {
  const getBackgroundColor = () => {
    switch (variant) {
      case 'primary':
        return colors.primary.light;
      case 'success':
        return '#E6F4EA'; // Light green
      case 'warning':
        return '#FFF8E1'; // Light yellow
      case 'error':
        return '#FDEDED'; // Light red
      case 'info':
        return '#E8F4FD'; // Light blue
      default:
        return colors.neutral.light;
    }
  };

  const getTextColor = () => {
    switch (variant) {
      case 'primary':
        return colors.primary.dark;
      case 'success':
        return colors.status.success;
      case 'warning':
        return '#F57C00'; // Dark orange
      case 'error':
        return colors.status.error;
      case 'info':
        return colors.status.info;
      default:
        return colors.text.secondary;
    }
  };

  const getSizeStyle = () => {
    switch (size) {
      case 'small':
        return styles.smallBadge;
      case 'medium':
        return styles.mediumBadge;
      case 'large':
        return styles.largeBadge;
      default:
        return styles.mediumBadge;
    }
  };

  const getTextSizeStyle = () => {
    switch (size) {
      case 'small':
        return { fontSize: typography.fontSize.xs };
      case 'medium':
        return { fontSize: typography.fontSize.sm };
      case 'large':
        return { fontSize: typography.fontSize.md };
      default:
        return { fontSize: typography.fontSize.sm };
    }
  };

  // Display count or label
  const displayText = count !== undefined ? count.toString() : label;
  
  // Use count style for notification badges
  const isCountBadge = count !== undefined;
  
  return (
    <View
      style={[
        styles.badge,
        getSizeStyle(),
        isCountBadge && styles.countBadge,
        { backgroundColor: isCountBadge ? colors.status.error : getBackgroundColor() },
        style,
      ]}
    >
      <Typography
        variant="caption"
        style={[
          { color: isCountBadge ? colors.neutral.white : getTextColor() },
          getTextSizeStyle(),
          isCountBadge && styles.countText,
          textStyle,
        ]}
      >
        {displayText}
      </Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: borderRadius.round,
    justifyContent: 'center',
    alignItems: 'center',
  },
  smallBadge: {
    paddingVertical: spacing.xs / 2,
    paddingHorizontal: spacing.xs,
  },
  mediumBadge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  largeBadge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingVertical: 0,
    paddingHorizontal: 6,
  },
  countText: {
    fontWeight: 'bold',
    fontSize: typography.fontSize.xs,
  },
});