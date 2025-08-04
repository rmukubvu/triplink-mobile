import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Screen } from '../../components/layout/Screen';
import { Typography } from '../../components/ui/Typography';
import { Button } from '../../components/ui/Button';
import { Divider } from '../../components/ui/Divider';
import { tripService, Trip } from '../../services/trip/trip.service';
import { colors, spacing, borderRadius } from '../../theme/theme';
import { TripsStackParamList } from '../../navigation/types';
import { StatusUpdateModal } from './components/StatusUpdateModal';
import TrackingControls from '../../components/tracking/TrackingControls';
import MilestoneList from '../../components/tracking/MilestoneList';

type TripDetailRouteProp = RouteProp<TripsStackParamList, 'TripDetail'>;
type TripDetailNavigationProp = NativeStackNavigationProp<TripsStackParamList, 'TripDetail'>;

export const TripDetailScreen = () => {
  const route = useRoute<TripDetailRouteProp>();
  const navigation = useNavigation<TripDetailNavigationProp>();
  const { tripId } = route.params;
  
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Fetch trip details
  const fetchTripDetails = async () => {
    try {
      setLoading(true);
      const tripData = await tripService.getTripById(tripId);
      setTrip(tripData);
    } catch (error) {
      console.error('Failed to fetch trip details:', error);
      Alert.alert('Error', 'Failed to load trip details. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchTripDetails();
  }, [tripId]);

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchTripDetails();
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get status color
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

  // Get status label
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

  // Handle status update button press
  const handleUpdateStatus = () => {
    setStatusModalVisible(true);
  };

  // Handle status update submission
  const handleStatusUpdate = async (newStatus: string) => {
    if (!trip) return;
    
    try {
      setUpdatingStatus(true);
      
      // Call API to update trip status
      const updatedTrip = await tripService.updateTripStatus(trip.id, newStatus);
      
      // Update local state with the updated trip
      setTrip(updatedTrip);
      
      // Close modal
      setStatusModalVisible(false);
      
      // Show success message
      Alert.alert(
        'Status Updated',
        `Trip status has been updated to ${getStatusLabel(newStatus)}.`
      );
    } catch (error) {
      console.error('Failed to update trip status:', error);
      Alert.alert(
        'Update Failed',
        'Failed to update trip status. Please try again.'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Mock data for development (remove in production)
  useEffect(() => {
    // Simulate API response with mock data
    const mockTrip: Trip = {
      id: tripId,
      status: 'IN_TRANSIT',
      originCity: 'Los Angeles',
      originState: 'CA',
      destinationCity: 'San Francisco',
      destinationState: 'CA',
      departureDate: '2025-07-25T08:00:00Z',
      estimatedArrival: '2025-07-25T16:00:00Z',
      currentLatitude: 36.1699,
      currentLongitude: -119.7462,
      lastLocationUpdate: '2025-07-25T11:30:00Z',
      trackingEnabled: true,
      loads: [
        { 
          id: 101, 
          bookingReference: 'BK-101', 
          status: 'IN_TRANSIT', 
          shipperId: 201, 
          pickupAddress: '123 Main St, Los Angeles, CA', 
          deliveryAddress: '456 Market St, San Francisco, CA', 
          description: 'Electronics - 5 pallets' 
        },
        { 
          id: 102, 
          bookingReference: 'BK-102', 
          status: 'IN_TRANSIT', 
          shipperId: 202, 
          pickupAddress: '789 Broadway, Los Angeles, CA', 
          deliveryAddress: '101 Mission St, San Francisco, CA', 
          description: 'Office Supplies - 3 pallets' 
        }
      ],
    };
    
    setTrip(mockTrip);
    setLoading(false);
    setRefreshing(false);
  }, [tripId]);

  // Render loading state
  if (loading && !trip) {
    return (
      <Screen loading={true}>
        <View />
      </Screen>
    );
  }

  // Render error state if no trip data
  if (!trip) {
    return (
      <Screen>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={colors.status.error} />
          <Typography variant="h5" style={styles.errorText}>
            Trip not found
          </Typography>
          <Button
            title="Go Back"
            onPress={() => navigation.goBack()}
            style={styles.errorButton}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      scrollable={true}
      refreshing={refreshing}
      onRefresh={handleRefresh}
    >
      {/* Trip Header */}
      <View style={styles.header}>
        <View style={styles.routeContainer}>
          <Typography variant="h4" style={styles.routeText}>
            {trip.originCity}, {trip.originState} to {trip.destinationCity}, {trip.destinationState}
          </Typography>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) }]}>
          <Typography variant="body2" style={styles.statusText}>
            {getStatusLabel(trip.status)}
          </Typography>
        </View>
      </View>

      {/* Trip Details */}
      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={20} color={colors.text.secondary} />
            <View style={styles.detailTextContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Departure
              </Typography>
              <Typography variant="body2">
                {formatDate(trip.departureDate)}
              </Typography>
            </View>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="time-outline" size={20} color={colors.text.secondary} />
            <View style={styles.detailTextContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Estimated Arrival
              </Typography>
              <Typography variant="body2">
                {formatDate(trip.estimatedArrival)}
              </Typography>
            </View>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="cube-outline" size={20} color={colors.text.secondary} />
            <View style={styles.detailTextContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Loads
              </Typography>
              <Typography variant="body2">
                {trip.loads.length} {trip.loads.length === 1 ? 'load' : 'loads'}
              </Typography>
            </View>
          </View>
          {trip.lastLocationUpdate && (
            <View style={styles.detailItem}>
              <Ionicons name="location-outline" size={20} color={colors.primary.main} />
              <View style={styles.detailTextContainer}>
                <Typography variant="caption" color={colors.text.secondary}>
                  Last Update
                </Typography>
                <Typography variant="body2" color={colors.primary.main}>
                  {new Date(trip.lastLocationUpdate).toLocaleTimeString()}
                </Typography>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Map Preview */}
      <View style={styles.mapContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Route Map
        </Typography>
        {trip.currentLatitude && trip.currentLongitude ? (
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: trip.currentLatitude,
              longitude: trip.currentLongitude,
              latitudeDelta: 0.5,
              longitudeDelta: 0.5,
            }}
          >
            {/* Origin Marker */}
            <Marker
              coordinate={{
                latitude: trip.currentLatitude - 0.2, // Mock origin for demo
                longitude: trip.currentLongitude - 0.2,
              }}
              title={`${trip.originCity}, ${trip.originState}`}
              description="Origin"
              pinColor={colors.status.info}
            />
            
            {/* Current Location Marker */}
            <Marker
              coordinate={{
                latitude: trip.currentLatitude,
                longitude: trip.currentLongitude,
              }}
              title="Current Location"
              description={`Last updated: ${new Date(trip.lastLocationUpdate || '').toLocaleTimeString()}`}
              pinColor={colors.status.warning}
            >
              <View style={styles.currentLocationMarker}>
                <Ionicons name="navigate" size={24} color={colors.neutral.white} />
              </View>
            </Marker>
            
            {/* Destination Marker */}
            <Marker
              coordinate={{
                latitude: trip.currentLatitude + 0.2, // Mock destination for demo
                longitude: trip.currentLongitude + 0.2,
              }}
              title={`${trip.destinationCity}, ${trip.destinationState}`}
              description="Destination"
              pinColor={colors.status.success}
            />
            
            {/* Route Line */}
            <Polyline
              coordinates={[
                { latitude: trip.currentLatitude - 0.2, longitude: trip.currentLongitude - 0.2 }, // Origin
                { latitude: trip.currentLatitude, longitude: trip.currentLongitude }, // Current
                { latitude: trip.currentLatitude + 0.2, longitude: trip.currentLongitude + 0.2 }, // Destination
              ]}
              strokeColor={colors.primary.main}
              strokeWidth={3}
            />
          </MapView>
        ) : (
          <View style={styles.noMapContainer}>
            <Ionicons name="map-outline" size={48} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.noMapText}>
              Map data not available
            </Typography>
          </View>
        )}
      </View>

      {/* Loads Section */}
      <View style={styles.loadsContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Loads ({trip.loads.length})
        </Typography>
        {trip.loads.map((load, index) => (
          <View key={load.id} style={styles.loadCard}>
            <View style={styles.loadHeader}>
              <Typography variant="h6">
                {load.bookingReference}
              </Typography>
              <View style={[styles.loadStatusBadge, { backgroundColor: getStatusColor(load.status) }]}>
                <Typography variant="caption" style={styles.loadStatusText}>
                  {getStatusLabel(load.status)}
                </Typography>
              </View>
            </View>
            
            <Typography variant="body2" style={styles.loadDescription}>
              {load.description}
            </Typography>
            
            <View style={styles.loadAddressContainer}>
              <View style={styles.addressItem}>
                <Ionicons name="location-outline" size={16} color={colors.text.secondary} />
                <Typography variant="caption" color={colors.text.secondary} style={styles.addressLabel}>
                  Pickup
                </Typography>
                <Typography variant="body2" style={styles.addressText}>
                  {load.pickupAddress}
                </Typography>
              </View>
              
              <View style={styles.addressDivider}>
                <Ionicons name="ellipsis-vertical" size={16} color={colors.text.secondary} />
              </View>
              
              <View style={styles.addressItem}>
                <Ionicons name="location-outline" size={16} color={colors.text.secondary} />
                <Typography variant="caption" color={colors.text.secondary} style={styles.addressLabel}>
                  Delivery
                </Typography>
                <Typography variant="body2" style={styles.addressText}>
                  {load.deliveryAddress}
                </Typography>
              </View>
            </View>
            
            {index < trip.loads.length - 1 && <Divider marginVertical="md" />}
          </View>
        ))}
      </View>

      {/* Tracking Controls */}
      <View style={styles.trackingContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Location Tracking
        </Typography>
        <TrackingControls 
          tripId={trip.id}
          onPermissionDenied={() => Alert.alert(
            'Permission Required',
            'Location tracking requires permission to access your location. Please enable this in your device settings.'
          )}
        />
      </View>
      
      {/* Milestones */}
      <View style={styles.milestonesContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Trip Milestones
        </Typography>
        <View style={styles.milestoneListContainer}>
          <MilestoneList tripId={trip.id} />
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <Button
          title="Update Status"
          onPress={handleUpdateStatus}
          style={styles.actionButton}
          icon="refresh-outline"
        />
        <Button
          title="View Messages"
          variant="outline"
          onPress={() => Alert.alert('Coming Soon', 'Messaging functionality will be implemented in a future task.')}
          style={styles.actionButton}
          icon="chatbubble-outline"
        />
      </View>

      {/* Status Update Modal */}
      {trip && (
        <StatusUpdateModal
          visible={statusModalVisible}
          onClose={() => setStatusModalVisible(false)}
          onUpdateStatus={handleStatusUpdate}
          currentStatus={trip.status}
          isLoading={updatingStatus}
        />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  routeContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },
  routeText: {
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    color: colors.neutral.white,
    fontWeight: 'bold',
  },
  detailsContainer: {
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
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  detailTextContainer: {
    marginLeft: spacing.xs,
  },
  mapContainer: {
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
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  map: {
    height: 200,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
  },
  currentLocationMarker: {
    backgroundColor: colors.status.warning,
    borderRadius: 12,
    padding: 4,
  },
  noMapContainer: {
    height: 200,
    backgroundColor: colors.neutral.background,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noMapText: {
    marginTop: spacing.sm,
  },
  loadsContainer: {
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
  loadCard: {
    marginBottom: spacing.sm,
  },
  loadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  loadStatusBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs / 2,
    borderRadius: borderRadius.sm,
  },
  loadStatusText: {
    color: colors.neutral.white,
    fontWeight: 'bold',
    fontSize: 10,
  },
  loadDescription: {
    marginBottom: spacing.sm,
  },
  loadAddressContainer: {
    backgroundColor: colors.neutral.background,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  addressLabel: {
    marginLeft: spacing.xs,
    marginRight: spacing.xs,
    width: 50,
  },
  addressText: {
    flex: 1,
  },
  addressDivider: {
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  errorText: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  errorButton: {
    minWidth: 150,
  },
  trackingContainer: {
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
  milestonesContainer: {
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
  milestoneListContainer: {
    maxHeight: 200,
  },
});

export default TripDetailScreen;