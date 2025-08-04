import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../../components/ui/Typography';
import { Divider } from '../../components/ui/Divider';
import { performanceMonitor } from './performanceMonitor';
import { colors, spacing, borderRadius } from '../../theme/theme';

/**
 * Performance Dashboard component for monitoring app performance metrics
 * This component displays performance metrics collected by the performanceMonitor
 */
export const PerformanceDashboard: React.FC<{
  visible: boolean;
  onClose: () => void;
}> = ({ visible, onClose }) => {
  const [metrics, setMetrics] = useState<any[]>([]);
  const [componentMetrics, setComponentMetrics] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Refresh metrics
  const refreshMetrics = useCallback(() => {
    setMetrics(performanceMonitor.getMetrics());
    setComponentMetrics(performanceMonitor.getComponentMetrics());
    setRefreshKey(prev => prev + 1);
  }, []);

  // Load metrics on mount and when visible changes
  useEffect(() => {
    if (visible) {
      refreshMetrics();
    }
  }, [visible, refreshMetrics]);

  // Clear metrics
  const handleClearMetrics = () => {
    performanceMonitor.clearMetrics();
    refreshMetrics();
  };

  // Log metrics to console
  const handleLogMetrics = () => {
    performanceMonitor.logMetrics();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Typography variant="h4">Performance Dashboard</Typography>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionButton} onPress={refreshMetrics}>
            <Ionicons name="refresh" size={18} color={colors.primary.main} />
            <Typography variant="button" color={colors.primary.main} style={styles.actionText}>
              Refresh
            </Typography>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton} onPress={handleClearMetrics}>
            <Ionicons name="trash-outline" size={18} color={colors.primary.main} />
            <Typography variant="button" color={colors.primary.main} style={styles.actionText}>
              Clear
            </Typography>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton} onPress={handleLogMetrics}>
            <Ionicons name="code-outline" size={18} color={colors.primary.main} />
            <Typography variant="button" color={colors.primary.main} style={styles.actionText}>
              Log to Console
            </Typography>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.section}>
            <Typography variant="h5" style={styles.sectionTitle}>
              Component Render Metrics
            </Typography>
            <Divider marginVertical="sm" />
            
            {componentMetrics.length === 0 ? (
              <Typography variant="body2" color={colors.text.secondary}>
                No component metrics recorded yet
              </Typography>
            ) : (
              componentMetrics
                .sort((a, b) => b.averageRenderTime - a.averageRenderTime)
                .map((metric, index) => (
                  <View key={`${metric.componentName}-${refreshKey}-${index}`} style={styles.metricItem}>
                    <View style={styles.metricHeader}>
                      <Typography variant="body1" style={styles.metricName}>
                        {metric.componentName}
                      </Typography>
                      <Typography
                        variant="body2"
                        color={
                          metric.averageRenderTime > 16
                            ? colors.status.error
                            : metric.averageRenderTime > 8
                            ? colors.status.warning
                            : colors.status.success
                        }
                      >
                        {metric.averageRenderTime.toFixed(2)} ms
                      </Typography>
                    </View>
                    <View style={styles.metricDetails}>
                      <Typography variant="caption" color={colors.text.secondary}>
                        Renders: {metric.renderCount}
                      </Typography>
                      <Typography variant="caption" color={colors.text.secondary}>
                        Last: {metric.lastRenderTime.toFixed(2)} ms
                      </Typography>
                      <Typography variant="caption" color={colors.text.secondary}>
                        Total: {metric.totalRenderTime.toFixed(2)} ms
                      </Typography>
                    </View>
                  </View>
                ))
            )}
          </View>

          <View style={styles.section}>
            <Typography variant="h5" style={styles.sectionTitle}>
              Operation Metrics
            </Typography>
            <Divider marginVertical="sm" />
            
            {metrics.length === 0 ? (
              <Typography variant="body2" color={colors.text.secondary}>
                No operation metrics recorded yet
              </Typography>
            ) : (
              metrics
                .filter(metric => metric.duration)
                .sort((a, b) => (b.duration || 0) - (a.duration || 0))
                .map((metric, index) => (
                  <View key={`${metric.name}-${refreshKey}-${index}`} style={styles.metricItem}>
                    <View style={styles.metricHeader}>
                      <Typography variant="body1" style={styles.metricName}>
                        {metric.name}
                      </Typography>
                      <Typography
                        variant="body2"
                        color={
                          (metric.duration || 0) > 300
                            ? colors.status.error
                            : (metric.duration || 0) > 100
                            ? colors.status.warning
                            : colors.status.success
                        }
                      >
                        {metric.duration?.toFixed(2)} ms
                      </Typography>
                    </View>
                  </View>
                ))
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  closeButton: {
    padding: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    padding: spacing.sm,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.md,
    padding: spacing.xs,
  },
  actionText: {
    marginLeft: spacing.xs,
  },
  content: {
    flex: 1,
  },
  section: {
    backgroundColor: colors.neutral.white,
    margin: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  sectionTitle: {
    marginBottom: spacing.xs,
  },
  metricItem: {
    marginVertical: spacing.xs,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricName: {
    flex: 1,
  },
  metricDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
});