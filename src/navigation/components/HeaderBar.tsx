import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { NativeStackHeaderProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../../components/ui/Typography';
import { colors, spacing } from '../../theme/theme';
import { NotificationBadge } from '../../components/notification/NotificationBadge';

interface HeaderBarProps extends NativeStackHeaderProps {
  showBackButton?: boolean;
  rightComponent?: React.ReactNode;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  navigation,
  route,
  options,
  showBackButton = true,
  rightComponent,
}) => {
  const insets = useSafeAreaInsets();
  const canGoBack = navigation.canGoBack() && showBackButton;
  
  const title = typeof options.headerTitle === 'string' 
    ? options.headerTitle 
    : options.title || route.name;

  const customRightComponent = rightComponent || options.headerRight?.({
    tintColor: colors.primary.main,
    canGoBack,
  });

  return (
    <View 
      style={[
        styles.container, 
        { 
          paddingTop: Platform.OS === 'ios' ? insets.top : spacing.md,
          backgroundColor: options.headerStyle?.backgroundColor || colors.neutral.white,
        }
      ]}
    >
      <View style={styles.content}>
        <View style={styles.leftContainer}>
          {canGoBack && (
            <TouchableOpacity 
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons 
                name="chevron-back" 
                size={28} 
                color={colors.primary.main} 
              />
            </TouchableOpacity>
          )}
        </View>
        
        <View style={styles.titleContainer}>
          <Typography 
            variant="h4" 
            style={styles.title}
            numberOfLines={1}
          >
            {title}
          </Typography>
        </View>
        
        <View style={styles.rightContainer}>
          {customRightComponent || (
            route.name !== 'Notifications' && route.name !== 'NotificationSettings' ? (
              <NotificationBadge color={colors.primary.main} />
            ) : null
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: spacing.md,
  },
  leftContainer: {
    width: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  backButton: {
    padding: spacing.xs,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.text.primary,
  },
  rightContainer: {
    width: 50,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});