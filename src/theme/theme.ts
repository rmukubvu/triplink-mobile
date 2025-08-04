/**
 * TripLink Mobile App Theme
 * 
 * This file contains the theme configuration for the TripLink mobile app,
 * including colors, typography, spacing, and other design tokens.
 */

export const colors = {
  // Primary colors
  primary: {
    main: '#0066CC',
    light: '#4D94DB',
    dark: '#004C99',
    contrast: '#FFFFFF',
  },
  
  // Secondary colors
  secondary: {
    main: '#6C757D',
    light: '#A1A9B0',
    dark: '#495057',
    contrast: '#FFFFFF',
  },
  
  // Status colors
  status: {
    success: '#28A745',
    warning: '#FFC107',
    error: '#DC3545',
    info: '#17A2B8',
  },
  
  // Extended status colors for better access
  success: {
    main: '#28A745',
    light: '#48C664',
    dark: '#1E7E34',
  },
  
  warning: {
    main: '#FFC107',
    light: '#FFDA6A',
    dark: '#C79500',
  },
  
  error: {
    main: '#DC3545',
    light: '#E4606D',
    dark: '#BD2130',
  },
  
  info: {
    main: '#17A2B8',
    light: '#4DBBC8',
    dark: '#117A8B',
  },
  
  // Neutral colors
  neutral: {
    white: '#FFFFFF',
    background: '#F8F9FA',
    border: '#E0E0E0',
    light: '#F1F3F5',
    medium: '#CED4DA',
    dark: '#6C757D',
    black: '#212529',
  },
  
  // Text colors
  text: {
    primary: '#212529',
    secondary: '#6C757D',
    disabled: '#ADB5BD',
    hint: '#868E96',
  },
};

export const typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 30,
  },
  fontWeight: {
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
  },
  lineHeight: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 28,
    xl: 32,
    xxl: 36,
    xxxl: 42,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  round: 9999,
  full: 9999, // Alias for round to fix errors
};

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.23,
    shadowRadius: 2.62,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 8,
  },
};

export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
};

export default theme;