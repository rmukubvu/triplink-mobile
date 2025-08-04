import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing } from '../../theme/theme';

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  thickness?: number;
  color?: string;
  style?: ViewStyle;
  marginVertical?: keyof typeof spacing | number;
  marginHorizontal?: keyof typeof spacing | number;
}

export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  thickness = 1,
  color = colors.neutral.border,
  style,
  marginVertical,
  marginHorizontal,
}) => {
  const getMarginVertical = () => {
    if (marginVertical === undefined) return undefined;
    if (typeof marginVertical === 'number') return marginVertical;
    return spacing[marginVertical];
  };

  const getMarginHorizontal = () => {
    if (marginHorizontal === undefined) return undefined;
    if (typeof marginHorizontal === 'number') return marginHorizontal;
    return spacing[marginHorizontal];
  };

  return (
    <View
      style={[
        orientation === 'horizontal' ? styles.horizontal : styles.vertical,
        {
          backgroundColor: color,
          ...(orientation === 'horizontal'
            ? { height: thickness, marginVertical: getMarginVertical() || spacing.sm }
            : { width: thickness, marginHorizontal: getMarginHorizontal() || spacing.sm }),
        },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  horizontal: {
    width: '100%',
  },
  vertical: {
    height: '100%',
  },
});