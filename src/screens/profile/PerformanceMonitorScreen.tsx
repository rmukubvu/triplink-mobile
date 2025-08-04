import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { Screen } from '../../components/layout/Screen';
import { Typography } from '../../components/ui/Typography';
import { Divider } from '../../components/ui/Divider';
import { colors, spacing } from '../../theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { performanceMonitor } from '../../utils/performance/performanceMonitor';
import { PerformanceDashboard } from '../../utils/performance/PerformanceDashboard';

export const PerformanceMonitorScreen: React.FC = () => {
  const [isMonitoringEnabled, setIsMonitoringEnabled] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  
  // Initialize state from performance monitor
  useEffect(() => {
    // Check if monitoring is enabled
    setIsMonitoringEnabled(performanceMonitor.isEnabled);
  }, []);
  
  // Toggle performance monitoring
  const toggleMonitoring = (value: boolean) => {
    setIsMonitoringEnabled(value);
    performanceMonitor.setEnabled(value);
  };
  
  // Clear all metrics
  const handleClearMetrics = () => {
    performanceMonitor.clearMetrics();
  };
  
  // Show performance dashboard
  const handleShowDashboard = () => {
    setShowDashboard(true);
  };
  
  return (
    <Screen scrollable>
      <Typography variant="h4" style={styles.title}>
        Performance Monitoring
      </Typography>
      
      <View style={styles.section}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Typography variant="body1">Enable Performance Monitoring</Typography>
            <Typography variant="caption" color={colors.text.secondary}>
              Track component render times and operations
            </Typography>
          </View>
          <Switch
            value={isMonitoringEnabled}
            onValueChange={toggleMonitoring}
            trackColor={{ false: colors.neutral.border, true: colors.primary.light }}
            thumbColor={isMonitoringEnabled ? colors.primary.main : colors.neutral.light}
          />
        </View>
      </View>
      
      <Divider marginVertical="md" />
      
      <View style={styles.section}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Performance Tools
        </Typography>
        
        <TouchableOpacity
          style={styles.actionRow}
          onPress={handleShowDashboard}
          disabled={!isMonitoringEnabled}
        >
          <Ionicons
            name="analytics-outline"
            size={24}
            color={isMonitoringEnabled ? colors.primary.main : colors.text.secondary}
          />
          <View style={styles.actionInfo}>
            <Typography
              variant="body1"
              color={isMonitoringEnabled ? colors.text.primary : colors.text.secondary}
            >
              View Performance Dashboard
            </Typography>
            <Typography variant="caption" color={colors.text.secondary}>
              See detailed metrics about app performance
            </Typography>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={isMonitoringEnabled ? colors.text.secondary : colors.neutral.border}
          />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionRow}
          onPress={handleClearMetrics}
          disabled={!isMonitoringEnabled}
        >
          <Ionicons
            name="trash-outline"
            size={24}
            color={isMonitoringEnabled ? colors.primary.main : colors.text.secondary}
          />
          <View style={styles.actionInfo}>
            <Typography
              variant="body1"
              color={isMonitoringEnabled ? colors.text.primary : colors.text.secondary}
            >
              Clear All Metrics
            </Typography>
            <Typography variant="caption" color={colors.text.secondary}>
              Reset all collected performance data
            </Typography>
          </View>
        </TouchableOpacity>
      </View>
      
      <Divider marginVertical="md" />
      
      <View style={styles.section}>
        <Typography variant="h5" style={styles.sectionTitle}>
          About Performance Monitoring
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
          Performance monitoring helps identify slow components and operations in the app.
          When enabled, it tracks render times and operation durations to help optimize
          the app's performance.
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
          Note: Enabling performance monitoring may slightly impact app performance
          due to the overhead of tracking metrics.
        </Typography>
      </View>
      
      <PerformanceDashboard
        visible={showDashboard}
        onClose={() => setShowDashboard(false)}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  title: {
    marginBottom: spacing.md,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  settingInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  actionInfo: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  infoText: {
    marginBottom: spacing.md,
  },
});

export default PerformanceMonitorScreen;