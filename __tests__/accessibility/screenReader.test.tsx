/**
 * Screen Reader Compatibility Tests
 * 
 * These tests verify that components are properly accessible with screen readers.
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { Button } from '../../src/components/ui/Button';
import { Typography } from '../../src/components/ui/Typography';
import { Screen } from '../../src/components/layout/Screen';
import { View, Text, TouchableOpacity } from 'react-native';

describe('Screen Reader Compatibility Tests', () => {
  /**
   * Test button accessibility
   */
  it('should have proper accessibility props on Button component', () => {
    const onPress = jest.fn();
    const { getByA11yRole } = render(
      <Button 
        title="Accessible Button" 
        onPress={onPress} 
        accessibilityLabel="Custom button label"
        accessibilityHint="Performs an action when pressed"
      />
    );
    
    const button = getByA11yRole('button');
    expect(button).toBeTruthy();
    expect(button.props.accessibilityLabel).toBe('Custom button label');
    expect(button.props.accessibilityHint).toBe('Performs an action when pressed');
  });
  
  /**
   * Test typography accessibility
   */
  it('should have proper accessibility props on Typography component', () => {
    const { getByText } = render(
      <Typography 
        variant="h1" 
        accessibilityRole="header"
      >
        Accessible Heading
      </Typography>
    );
    
    const heading = getByText('Accessible Heading');
    expect(heading).toBeTruthy();
    expect(heading.props.accessibilityRole).toBe('header');
  });
  
  /**
   * Test screen component accessibility
   */
  it('should have proper accessibility props on Screen component', () => {
    const { getByTestId } = render(
      <Screen 
        testID="screen"
        accessibilityLabel="Main screen"
      >
        <Text>Screen content</Text>
      </Screen>
    );
    
    const screen = getByTestId('screen');
    expect(screen).toBeTruthy();
    expect(screen.props.accessibilityLabel).toBe('Main screen');
  });
  
  /**
   * Test form field accessibility
   */
  it('should have proper accessibility props on form fields', () => {
    const { getByLabelText } = render(
      <View>
        <Text accessibilityRole="text" nativeID="email-label">Email</Text>
        <View 
          accessibilityLabel="Email input field"
          accessibilityHint="Enter your email address"
          accessibilityRole="text"
          accessibilityLabelledBy="email-label"
          testID="email-input"
        >
          <Text>test@example.com</Text>
        </View>
      </View>
    );
    
    const emailLabel = getByLabelText('Email');
    expect(emailLabel).toBeTruthy();
  });
  
  /**
   * Test touchable element accessibility
   */
  it('should have proper accessibility props on touchable elements', () => {
    const onPress = jest.fn();
    const { getByA11yRole } = render(
      <TouchableOpacity
        onPress={onPress}
        accessibilityLabel="Delete item"
        accessibilityHint="Removes this item from your list"
        accessibilityRole="button"
        accessibilityState={{ disabled: false }}
      >
        <Text>Delete</Text>
      </TouchableOpacity>
    );
    
    const deleteButton = getByA11yRole('button');
    expect(deleteButton).toBeTruthy();
    expect(deleteButton.props.accessibilityLabel).toBe('Delete item');
    expect(deleteButton.props.accessibilityHint).toBe('Removes this item from your list');
    expect(deleteButton.props.accessibilityState).toEqual({ disabled: false });
  });
  
  /**
   * Test image accessibility
   */
  it('should have proper accessibility props on images', () => {
    const { getByA11yRole } = render(
      <View
        accessibilityLabel="Profile picture of John Doe"
        accessibilityRole="image"
        testID="profile-image"
      />
    );
    
    const image = getByA11yRole('image');
    expect(image).toBeTruthy();
    expect(image.props.accessibilityLabel).toBe('Profile picture of John Doe');
  });
  
  /**
   * Test list accessibility
   */
  it('should have proper accessibility props on lists', () => {
    const { getByA11yRole, getAllByA11yRole } = render(
      <View accessibilityRole="list">
        <View accessibilityRole="listitem">
          <Text>Item 1</Text>
        </View>
        <View accessibilityRole="listitem">
          <Text>Item 2</Text>
        </View>
        <View accessibilityRole="listitem">
          <Text>Item 3</Text>
        </View>
      </View>
    );
    
    const list = getByA11yRole('list');
    expect(list).toBeTruthy();
    
    const items = getAllByA11yRole('listitem');
    expect(items).toHaveLength(3);
  });
  
  /**
   * Test modal accessibility
   */
  it('should have proper accessibility props on modals', () => {
    const { getByA11yRole } = render(
      <View 
        accessibilityRole="dialog"
        accessibilityLabel="Confirmation dialog"
        accessibilityViewIsModal={true}
      >
        <Text>Are you sure you want to continue?</Text>
        <Button title="Yes" onPress={() => {}} />
        <Button title="No" onPress={() => {}} />
      </View>
    );
    
    const dialog = getByA11yRole('dialog');
    expect(dialog).toBeTruthy();
    expect(dialog.props.accessibilityLabel).toBe('Confirmation dialog');
    expect(dialog.props.accessibilityViewIsModal).toBe(true);
  });
});