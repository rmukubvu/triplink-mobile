import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity, TouchableOpacityProps } from 'react-native';
import { colors, spacing, borderRadius, shadows } from '../../theme/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: keyof typeof spacing | number;
  onPress?: () => void;
  disabled?: boolean;
}

export const Card: React.FC<CardProps> = ({ 
  children, 
  style, 
  variant = 'default',
  padding = 'md',
  onPress,
  disabled = false
}) => {
  const getCardStyle = () => {
    switch (variant) {
      case 'default':
        return styles.defaultCard;
      case 'elevated':
        return styles.elevatedCard;
      case 'outlined':
        return styles.outlinedCard;
      default:
        return styles.defaultCard;
    }
  };

  const getPaddingStyle = () => {
    if (typeof padding === 'number') {
      return { padding };
    }
    return { padding: spacing[padding] };
  };

  const Container = onPress ? TouchableOpacity : View;
  const containerProps = onPress ? { 
    onPress, 
    disabled,
    activeOpacity: 0.7
  } : {};

  return (
    <Container 
      style={[
        styles.card, 
        getCardStyle(), 
        getPaddingStyle(),
        disabled && styles.disabledCard,
        style
      ]}
      {...containerProps}
    >
      {children}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.sm,
    marginVertical: spacing.sm,
    backgroundColor: colors.neutral.white,
  },
  defaultCard: {
    backgroundColor: colors.neutral.white,
  },
  elevatedCard: {
    backgroundColor: colors.neutral.white,
    ...shadows.md,
  },
  outlinedCard: {
    backgroundColor: colors.neutral.white,
    borderWidth: 1,
    borderColor: colors.neutral.border,
  },
  disabledCard: {
    opacity: 0.6,
  }
});