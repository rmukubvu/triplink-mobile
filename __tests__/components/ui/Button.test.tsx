import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '../../../src/components/ui/Button';
import { colors } from '../../../src/theme/theme';

describe('Button Component', () => {
  it('renders correctly with default props', () => {
    const { getByText } = render(<Button title="Test Button" onPress={() => {}} />);
    
    const button = getByText('Test Button');
    expect(button).toBeTruthy();
  });
  
  it('calls onPress when pressed', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(<Button title="Test Button" onPress={onPressMock} />);
    
    const button = getByText('Test Button');
    fireEvent.press(button);
    
    expect(onPressMock).toHaveBeenCalledTimes(1);
  });
  
  it('renders different variants correctly', () => {
    const { getByText, rerender } = render(<Button title="Primary Button" onPress={() => {}} variant="primary" />);
    
    // Primary button (default)
    let button = getByText('Primary Button');
    expect(button).toBeTruthy();
    
    // Outline button
    rerender(<Button title="Outline Button" onPress={() => {}} variant="outline" />);
    button = getByText('Outline Button');
    expect(button).toBeTruthy();
    
    // Text button
    rerender(<Button title="Text Button" onPress={() => {}} variant="text" />);
    button = getByText('Text Button');
    expect(button).toBeTruthy();
  });
  
  it('renders different sizes correctly', () => {
    const { getByText, rerender } = render(<Button title="Medium Button" onPress={() => {}} size="medium" />);
    
    // Medium button (default)
    let button = getByText('Medium Button');
    expect(button).toBeTruthy();
    
    // Small button
    rerender(<Button title="Small Button" onPress={() => {}} size="small" />);
    button = getByText('Small Button');
    expect(button).toBeTruthy();
    
    // Large button
    rerender(<Button title="Large Button" onPress={() => {}} size="large" />);
    button = getByText('Large Button');
    expect(button).toBeTruthy();
  });
  
  it('renders disabled state correctly', () => {
    const onPressMock = jest.fn();
    const { getByText } = render(<Button title="Disabled Button" onPress={onPressMock} disabled={true} />);
    
    const button = getByText('Disabled Button');
    fireEvent.press(button);
    
    // onPress should not be called when disabled
    expect(onPressMock).not.toHaveBeenCalled();
  });
  
  it('renders loading state correctly', () => {
    const { getByTestId, queryByText } = render(<Button title="Loading Button" onPress={() => {}} loading={true} />);
    
    // Button text should be hidden when loading
    expect(queryByText('Loading Button')).toBeNull();
    
    // ActivityIndicator should be visible
    const activityIndicator = getByTestId('button-loading-indicator');
    expect(activityIndicator).toBeTruthy();
  });
  
  it('renders with custom style', () => {
    const customStyle = { backgroundColor: 'purple', borderRadius: 10 };
    const { getByTestId } = render(<Button title="Custom Button" onPress={() => {}} style={customStyle} />);
    
    const buttonContainer = getByTestId('button-container');
    expect(buttonContainer.props.style).toEqual(expect.arrayContaining([
      expect.objectContaining(customStyle)
    ]));
  });
  
  it('renders with custom text color', () => {
    const customTextColor = 'purple';
    const { getByText } = render(<Button title="Custom Text Color" onPress={() => {}} textColor={customTextColor} />);
    
    const buttonText = getByText('Custom Text Color');
    expect(buttonText.props.style).toEqual(expect.arrayContaining([
      expect.objectContaining({ color: customTextColor })
    ]));
  });
  
  it('renders with left icon', () => {
    const leftIcon = <TestIcon testID="left-icon" />;
    const { getByTestId } = render(<Button title="Icon Button" onPress={() => {}} leftIcon={leftIcon} />);
    
    const icon = getByTestId('left-icon');
    expect(icon).toBeTruthy();
  });
  
  it('renders with right icon', () => {
    const rightIcon = <TestIcon testID="right-icon" />;
    const { getByTestId } = render(<Button title="Icon Button" onPress={() => {}} rightIcon={rightIcon} />);
    
    const icon = getByTestId('right-icon');
    expect(icon).toBeTruthy();
  });
});

// Helper component for icon testing
const TestIcon = ({ testID }: { testID: string }) => {
  return <div testID={testID} />;
};