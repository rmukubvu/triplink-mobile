import React, { ComponentType } from 'react';
import { TouchableWithoutFeedback } from 'react-native';
import { useAuth } from './AuthContext';

/**
 * Higher-order component that tracks user activity
 * Wraps the component with a TouchableWithoutFeedback that updates
 * the last activity timestamp on any user interaction
 */
export const withActivityTracking = <P extends object>(
  Component: ComponentType<P>
): React.FC<P> => {
  return (props: P) => {
    const { updateLastActivity } = useAuth();

    return (
      <TouchableWithoutFeedback onPress={updateLastActivity}>
        <Component {...props} />
      </TouchableWithoutFeedback>
    );
  };
};