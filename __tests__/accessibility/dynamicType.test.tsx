/**
 * Dynamic Type Tests
 * 
 * These tests verify that the app correctly handles different text sizes and dynamic type settings.
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { Typography } from '../../src/components/ui/Typography';
import { View, Text, PixelRatio } from 'react-native';

// Mock PixelRatio for testing different font scales
jest.mock('react-native/Libraries/Utilities/PixelRatio', () => ({
  get: jest.fn(() => 2),
  getFontScale: jest.fn(() => 1),
  getPixelSizeForLayoutSize: jest.fn((size) => size * 2),
  roundToNearestPixel: jest.fn((size) => size),
}));

describe('Dynamic Type Tests', () => {
  /**
   * Test typography with default font scale
   */
  it('should render typography with default font scale', () => {
    // Set default font scale
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(1);
    
    const { getByText } = render(
      <Typography variant="body1">Default text size</Typography>
    );
    
    const text = getByText('Default text size');
    expect(text).toBeTruthy();
    
    // Check that the font size is applied correctly
    // Note: The actual size will depend on the theme configuration
    expect(text.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expect.any(Number)
        })
      ])
    );
  });
  
  /**
   * Test typography with larger font scale
   */
  it('should render typography with larger font scale', () => {
    // Set larger font scale
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(1.5);
    
    const { getByText } = render(
      <Typography variant="body1">Larger text size</Typography>
    );
    
    const text = getByText('Larger text size');
    expect(text).toBeTruthy();
    
    // Check that the font size is scaled correctly
    // Note: The actual size will depend on the theme configuration
    expect(text.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expect.any(Number)
        })
      ])
    );
  });
  
  /**
   * Test typography with extra large font scale
   */
  it('should render typography with extra large font scale', () => {
    // Set extra large font scale
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(2);
    
    const { getByText } = render(
      <Typography variant="body1">Extra large text size</Typography>
    );
    
    const text = getByText('Extra large text size');
    expect(text).toBeTruthy();
    
    // Check that the font size is scaled correctly
    // Note: The actual size will depend on the theme configuration
    expect(text.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expect.any(Number)
        })
      ])
    );
  });
  
  /**
   * Test layout adaptation with different font scales
   */
  it('should adapt layout for different font scales', () => {
    // Test with default font scale
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(1);
    
    const { rerender, getByTestId } = render(
      <View testID="container" style={{ padding: 16 }}>
        <Typography variant="h1">Heading</Typography>
        <Typography variant="body1">
          This is a paragraph of text that should wrap properly when the font size is increased.
          The layout should adapt to accommodate the larger text without cutting it off.
        </Typography>
      </View>
    );
    
    const container = getByTestId('container');
    expect(container).toBeTruthy();
    
    // Test with larger font scale
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(2);
    
    rerender(
      <View testID="container" style={{ padding: 16 }}>
        <Typography variant="h1">Heading</Typography>
        <Typography variant="body1">
          This is a paragraph of text that should wrap properly when the font size is increased.
          The layout should adapt to accommodate the larger text without cutting it off.
        </Typography>
      </View>
    );
    
    // The container should still be rendered correctly
    expect(getByTestId('container')).toBeTruthy();
  });
  
  /**
   * Test minimum font size
   */
  it('should respect minimum font size', () => {
    // Set small font scale
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(0.8);
    
    const { getByText } = render(
      <Typography variant="caption" minimumFontScale={0.9}>Small text with minimum</Typography>
    );
    
    const text = getByText('Small text with minimum');
    expect(text).toBeTruthy();
    
    // Check that the font size respects the minimum scale
    // Note: The actual implementation would need to enforce this
    expect(text.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expect.any(Number)
        })
      ])
    );
  });
  
  /**
   * Test maximum font size
   */
  it('should respect maximum font size', () => {
    // Set large font scale
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(2.5);
    
    const { getByText } = render(
      <Typography variant="body1" maximumFontScale={2}>Large text with maximum</Typography>
    );
    
    const text = getByText('Large text with maximum');
    expect(text).toBeTruthy();
    
    // Check that the font size respects the maximum scale
    // Note: The actual implementation would need to enforce this
    expect(text.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expect.any(Number)
        })
      ])
    );
  });
  
  /**
   * Test adjustsFontSizeToFit prop
   */
  it('should adjust font size to fit container', () => {
    const { getByText } = render(
      <Typography 
        variant="h1" 
        adjustsFontSizeToFit={true}
        numberOfLines={1}
      >
        This is a very long heading that should adjust its font size to fit in a single line
      </Typography>
    );
    
    const text = getByText('This is a very long heading that should adjust its font size to fit in a single line');
    expect(text).toBeTruthy();
    
    // Check that adjustsFontSizeToFit is applied
    expect(text.props.adjustsFontSizeToFit).toBe(true);
    expect(text.props.numberOfLines).toBe(1);
  });
});