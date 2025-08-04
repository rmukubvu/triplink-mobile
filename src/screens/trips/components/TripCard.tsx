import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../../../components/ui/Typography';
import { colors, spacing, borderRadius } from '../../../theme/theme';
import { Trip } from '../../../services/trip/trip.service';

interface TripCardProps {
  trip: Trip;
  onPress: (tripId: number) => void;
  showHighlight?: boolean;
}

export const TripCard: React.FC<TripCardProps> = ({ trip, onPress, showHighlight = false }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return colors.status.info;
      case 'IN_TRANSIT':
        return colors.status.warning;
      case 'COMPLETED':
        return colors.status.success;
      case 'CANCELLED':
        return colors.status.error;
      default:
        return colors.status.info;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return 'Scheduled';
      case 'IN_TRANSIT':
        return 'In Transit';
      case 'COMPLETED':
        return 'Completed';
      case 'CANCELLED':
        return 'Cancelled';
      default:
        return status;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return 'calendar-outline';
      case 'IN_TRANSIT':
        return 'car-outline';
      case 'COMPLETED':
        return 'checkmark-circle-outline';
      case 'CANCELLED':
        return 'close-circle-outline';
      default:
        return 'help-circle-outline';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };
  
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <TouchableOpacity
      style={[
        styles.container, 
        showHighlight && { borderLeftWidth: 4, borderLeftColor: getStatusColor(trip.status) }
      ]}
      onPress={() => onPress(trip.id)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.routeContainer}>
          <Typography variant="h5">
            {trip.originCity}, {trip.originState} to {trip.destinationCity}, {trip.destinationState}
          </Typography>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) }]}>
          <Ionicons 
            name={getStatusIcon(trip.status)} 
            size={12} 
            color={colors.neutral.white} 
            style={styles.statusIcon} 
          />
          <Typography variant="caption" style={styles.statusText}>
            {getStatusLabel(trip.status)}
          </Typography>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              Departure: {formatDate(trip.departureDate)}
            </Typography>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              {formatTime(trip.departureDate)}
            </Typography>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="navigate-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              ETA: {formatDate(trip.estimatedArrival)}
            </Typography>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              {formatTime(trip.estimatedArrival)}
            </Typography>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="cube-outline" size={16} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.infoText}>
              Loads: {trip.loads.length}
            </Typography>
          </View>
          {trip.trackingEnabled && (
            <View style={styles.infoItem}>
              <Ionicons 
                name="location-outline" 
                size={16} 
                color={trip.status === 'IN_TRANSIT' ? colors.primary.main : colors.text.secondary} 
              />
              <Typography 
                variant="body2" 
                color={trip.status === 'IN_TRANSIT' ? colors.primary.main : colors.text.secondary} 
                style={styles.infoText}
              >
                {trip.status === 'IN_TRANSIT' ? 'Tracking Active' : 'Tracking Ready'}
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
};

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
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  routeContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },
  statusBadge: {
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