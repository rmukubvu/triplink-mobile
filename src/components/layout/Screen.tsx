import React from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView, 
  StatusBar,
  ScrollView,
  ViewStyle,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../../theme/theme';

interface ScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  loading?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  backgroundColor?: string;
  statusBarStyle?: 'light-content' | 'dark-content';
  padding?: keyof typeof spacing | number | boolean;
}

export const Screen: React.FC<ScreenProps> = ({
  children,
  scrollable = false,
  refreshing = false,
  onRefresh,
  loading = false,
  style,
  contentContainerStyle,
  backgroundColor = colors.neutral.white,
  statusBarStyle = 'dark-content',
  padding = true,
}) => {
  const insets = useSafeAreaInsets();

  const getPaddingStyle = () => {
    if (padding === false) return {};
    if (padding === true) return { padding: spacing.md };
    if (typeof padding === 'number') return { padding };
    return { padding: spacing[padding] };
  };

  const Container = scrollable ? ScrollView : View;
  const containerProps = scrollable
    ? { 
        contentContainerStyle: [
          styles.scrollContent, 
          getPaddingStyle(),
          contentContainerStyle
        ],
        refreshControl: onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        ) : undefined,
        showsVerticalScrollIndicator: false
      }
    : {};

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <StatusBar barStyle={statusBarStyle} backgroundColor={backgroundColor} />
      <Container
        style={[styles.container, { backgroundColor }, style]}
        {...containerProps}
      >
        {!scrollable && padding && <View style={getPaddingStyle()}>{children}</View>}
        {!scrollable && !padding && children}
        {scrollable && children}
        
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.primary.main} />
          </View>
        )}
      </Container>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
});