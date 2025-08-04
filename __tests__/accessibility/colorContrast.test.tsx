/**
 * Color Contrast Compliance Tests
 * 
 * These tests verify that UI elements have sufficient color contrast for accessibility.
 */

import { colors } from '../../src/theme/theme';

// Helper function to calculate contrast ratio
// Based on WCAG 2.0 formula: https://www.w3.org/TR/WCAG20-TECHS/G17.html
const calculateContrastRatio = (color1: string, color2: string): number => {
  // Convert hex to RGB
  const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const hex2 = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex2);
    
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 };
  };
  
  // Calculate relative luminance
  const calculateLuminance = (rgb: { r: number; g: number; b: number }): number => {
    const sRGB = {
      r: rgb.r / 255,
      g: rgb.g / 255,
      b: rgb.b / 255,
    };
    
    const rgb2 = {
      r: sRGB.r <= 0.03928 ? sRGB.r / 12.92 : Math.pow((sRGB.r + 0.055) / 1.055, 2.4),
      g: sRGB.g <= 0.03928 ? sRGB.g / 12.92 : Math.pow((sRGB.g + 0.055) / 1.055, 2.4),
      b: sRGB.b <= 0.03928 ? sRGB.b / 12.92 : Math.pow((sRGB.b + 0.055) / 1.055, 2.4),
    };
    
    return 0.2126 * rgb2.r + 0.7152 * rgb2.g + 0.0722 * rgb2.b;
  };
  
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);
  
  const luminance1 = calculateLuminance(rgb1);
  const luminance2 = calculateLuminance(rgb2);
  
  const lighter = Math.max(luminance1, luminance2);
  const darker = Math.min(luminance1, luminance2);
  
  return (lighter + 0.05) / (darker + 0.05);
};

describe('Color Contrast Compliance Tests', () => {
  /**
   * Test text color contrast
   */
  it('should have sufficient contrast for text colors', () => {
    // Test primary text on various backgrounds
    const primaryText = colors.text.primary;
    
    // Test on light backgrounds
    expect(calculateContrastRatio(primaryText, colors.neutral.white)).toBeGreaterThanOrEqual(4.5);
    expect(calculateContrastRatio(primaryText, colors.neutral.light)).toBeGreaterThanOrEqual(4.5);
    
    // Test secondary text on light backgrounds
    const secondaryText = colors.text.secondary;
    expect(calculateContrastRatio(secondaryText, colors.neutral.white)).toBeGreaterThanOrEqual(4.5);
  });
  
  /**
   * Test button color contrast
   */
  it('should have sufficient contrast for button colors', () => {
    // Primary button (text on primary color)
    expect(calculateContrastRatio(colors.neutral.white, colors.primary.main)).toBeGreaterThanOrEqual(4.5);
    
    // Secondary button (text on secondary color)
    expect(calculateContrastRatio(colors.neutral.white, colors.secondary.main)).toBeGreaterThanOrEqual(4.5);
    
    // Error button (text on error color)
    expect(calculateContrastRatio(colors.neutral.white, colors.error.main)).toBeGreaterThanOrEqual(4.5);
  });
  
  /**
   * Test status color contrast
   */
  it('should have sufficient contrast for status indicators', () => {
    // Success status
    expect(calculateContrastRatio(colors.neutral.white, colors.status.success)).toBeGreaterThanOrEqual(4.5);
    
    // Warning status
    expect(calculateContrastRatio(colors.neutral.black, colors.status.warning)).toBeGreaterThanOrEqual(4.5);
    
    // Error status
    expect(calculateContrastRatio(colors.neutral.white, colors.status.error)).toBeGreaterThanOrEqual(4.5);
    
    // Info status
    expect(calculateContrastRatio(colors.neutral.white, colors.status.info)).toBeGreaterThanOrEqual(4.5);
  });
  
  /**
   * Test disabled state contrast
   */
  it('should have sufficient contrast for disabled states', () => {
    // Disabled text on light background
    expect(calculateContrastRatio(colors.text.disabled, colors.neutral.white)).toBeGreaterThanOrEqual(3);
    
    // Disabled button
    expect(calculateContrastRatio(colors.neutral.white, colors.neutral.medium)).toBeGreaterThanOrEqual(3);
  });
  
  /**
   * Test form field contrast
   */
  it('should have sufficient contrast for form fields', () => {
    // Input text on input background
    expect(calculateContrastRatio(colors.text.primary, colors.neutral.white)).toBeGreaterThanOrEqual(4.5);
    
    // Input border
    expect(calculateContrastRatio(colors.neutral.medium, colors.neutral.white)).toBeGreaterThanOrEqual(3);
    
    // Input label
    expect(calculateContrastRatio(colors.text.secondary, colors.neutral.white)).toBeGreaterThanOrEqual(4.5);
  });
  
  /**
   * Test link color contrast
   */
  it('should have sufficient contrast for links', () => {
    // Link on light background
    expect(calculateContrastRatio(colors.primary.main, colors.neutral.white)).toBeGreaterThanOrEqual(4.5);
    
    // Link on light gray background
    expect(calculateContrastRatio(colors.primary.main, colors.neutral.light)).toBeGreaterThanOrEqual(4.5);
  });
});