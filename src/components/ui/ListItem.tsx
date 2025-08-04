import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors, spacing, borderRadius } from '../../theme/theme';
import { Typography } from './Typography';

interface ListItemProps {
  title: string;
  subtitle?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  selected?: boolean;
  containerStyle?: ViewStyle;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
  divider?: boolean;
  compact?: boolean;
}

export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  leftIcon,
  rightIcon,
  onPress,
  disabled = false,
  selected = false,
  containerStyle,
  titleStyle,
  subtitleStyle,
  divider = true,
  compact = false,
}) => {
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      style={[
        styles.container,
        compact ? styles.compactContainer : null,
        selected && styles.selectedContainer,
        disabled && styles.disabledContainer,
        divider && styles.divider,
        containerStyle,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
      <View style={styles.content}>
        <Typography
          variant={compact ? 'body2' : 'body1'}
          style={[styles.title, titleStyle]}
          numberOfLines={1}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            variant="caption"
            color={colors.text.secondary}
            style={[styles.subtitle, subtitleStyle]}
            numberOfLines={2}
          >
            {subtitle}
          </Typography>
        )}
      </View>
      {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.neutral.white,
  },
  compactContainer: {
    paddingVertical: spacing.sm,
  },
  selectedContainer: {
    backgroundColor: colors.neutral.light,
  },
  disabledContainer: {
    opacity: 0.5,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  leftIcon: {
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    marginBottom: 2,
  },
  subtitle: {
    marginTop: 2,
  },
  rightIcon: {
    marginLeft: spacing.md,
  },
});