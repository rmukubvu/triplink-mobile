import React, { memo, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../../../components/ui/Typography';
import { colors, spacing, borderRadius } from '../../../theme/theme';
import { Shipment } from '../../../services/shipment/shipment.service';
import { performanceMonitor } from '../../../utils/performance/performanceMonitor';

interface ShipmentCardProps {
  shipment: Shipment;
  onPress: (shipmentId: number) => void;
  showHighlight?: boolean;
}

const ShipmentCardComponent: React.FC<ShipmentCardProps> = ({ shipment, onPress, showHighlight = false }) => {
  const startTime = performance.now();
  const getStatusColor = useMemo(() => {
    switch (shipment.status) {
      case 'PENDING':
        return colors.status.info;
      case 'PICKED_UP':
        return colors.status.info;
      case 'IN_TRANSIT':
        return colors.status.warning;
      case 'DELIVERED':
        return colors.status.success;
      case 'CANCELLED':
        return colors.status.error;
      default:
        return colors.status.info;
    }
  }, [shipment.status]);

  const getStatusLabel = useMemo(() => {
    switch (shipment.status) {
      case 'PENDING':
        return 'Pending';
      case 'PICKED_UP':
        return 'Picked Up';
      case 'IN_TRANSIT':
        return 'In Transit';
      case 'DELIVERED':
        return 'Delivered';
      case 'CANCELLED':
        return 'Cancelled';
      default:
        return shipment.status;
    }
  }, [shipment.status]);

  const getStatusIcon = useMemo(() => {
    switch (shipment.status) {
      case 'PENDING':
        return 'time-outline';
      case 'PICKED_UP':
        return 'cube-outline';
      case 'IN_TRANSIT':
        return 'car-outline';
      case 'DELIVERED':
        return 'checkmark-circle-outline';
      case 'CANCELLED':
        return 'close-circle-outline';
      default:
        return 'help-circle-outline';
    }
  }, [shipment.status]);

  const formatDate = useMemo(() => (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, []);
  
  const formatTime = useMemo(() => (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, []);

  const result = (
    <TouchableOpacity
      style={[
        styles.container, 
        showHighlight && { borderLeftWidth: 4, borderLeftColor: getStatusColor }
      ]}
      onPress={() => onPress(shipment.id)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.routeContainer}>
          <Typography variant="h5">
            {shipment.bookingReference}
          </Typography>
          <Typography variant="body2" color={colors.text.secondary}>
            {shipment.originCity}, {shipment.originState} to {shipment.destinationCity}, {shipment.destinationState}
          </Typography>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor }]}>
          <Ionicons 
            name={getStatusIcon} 
            size={12} 
            color={colors.neutral.white} 
            style={styles.statusIcon} 
          />
          <Typography variant="caption" style={styles.statusText}>
            {getStatusLabel}
          </Typography>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              Pickup: {formatDate(shipment.pickupDate)}
            </Typography>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              {formatTime(shipment.pickupDate)}
            </Typography>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="navigate-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              ETA: {formatDate(shipment.estimatedDelivery)}
            </Typography>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              {formatTime(shipment.estimatedDelivery)}
            </Typography>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="business-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              Carrier: {shipment.carrierName}
            </Typography>
          </View>
          {shipment.trackingEnabled && (
            <View style={styles.infoItem}>
              <Ionicons 
                name="location-outline" 
                size={16} 
                color={shipment.status === 'IN_TRANSIT' ? colors.primary.main : colors.text.secondary} 
              />
              <Typography 
                variant="body2" 
                color={shipment.status === 'IN_TRANSIT' ? colors.primary.main : colors.text.secondary} 
                style={styles.infoText}
              >
                {shipment.status === 'IN_TRANSIT' ? 'Live Tracking' : 'Tracking Available'}
              </Typography>
            </View>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Ionicons name="chevron-forward" size={20} color={colors.text.secondary} />
      </View>
    </TouchableOpacity>
  );
  
  const endTime = performance.now();
  performanceMonitor.trackComponentRender(`ShipmentCard-${shipment.id}`, endTime - startTime);
  
  return result;
};

// Memoize the component to prevent unnecessary re-renders
export const ShipmentCard = memo(ShipmentCardComponent, (prevProps, nextProps) => {
  // Only re-render if these properties change
  return (
    prevProps.shipment.id === nextProps.shipment.id &&
    prevProps.shipment.status === nextProps.shipment.status &&
    prevProps.showHighlight === nextProps.showHighlight
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: colors.neutral.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  routeContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    borderRadius: borderRadius.sm,
  },
  statusIcon: {
    marginRight: spacing.xs / 2,
  },
  statusText: {
    color: colors.neutral.white,
    fontWeight: 'bold',
  },
  content: {
    marginBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    marginLeft: spacing.xs,
  },
  footer: {
    alignItems: 'flex-end',
  },
});