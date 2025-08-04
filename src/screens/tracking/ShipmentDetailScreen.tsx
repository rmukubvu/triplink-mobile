import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Alert, ScrollView } from 'react-native';
import { RouteProp, useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Screen } from '../../components/layout/Screen';
import { Typography } from '../../components/ui/Typography';
import { Button } from '../../components/ui/Button';
import { Divider } from '../../components/ui/Divider';
import { shipmentService, Shipment, StatusUpdate } from '../../services/shipment/shipment.service';
import shipmentMonitorService from '../../services/shipment/shipmentMonitor.service';
import { colors, spacing, borderRadius } from '../../theme/theme';
import { TrackingStackParamList } from '../../navigation/types';

type ShipmentDetailRouteProp = RouteProp<TrackingStackParamList, 'ShipmentDetail'>;
type ShipmentDetailNavigationProp = NativeStackNavigationProp<TrackingStackParamList, 'ShipmentDetail'>;

export const ShipmentDetailScreen = () => {
  const route = useRoute<ShipmentDetailRouteProp>();
  const navigation = useNavigation<ShipmentDetailNavigationProp>();
  const { shipmentId } = route.params;
  
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch shipment details
  const fetchShipmentDetails = async () => {
    try {
      setLoading(true);
      const shipmentData = await shipmentService.getShipmentById(shipmentId);
      setShipment(shipmentData);
    } catch (error) {
      console.error('Failed to fetch shipment details:', error);
      Alert.alert('Error', 'Failed to load shipment details. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Monitor ID for status updates
  const monitorIdRef = useRef<string | null>(null);

  // Initial fetch and setup monitoring
  useEffect(() => {
    fetchShipmentDetails();
    
    // Start monitoring when component mounts
    monitorIdRef.current = shipmentMonitorService.startMonitoring({
      shipmentId,
      interval: 30000, // Poll every 30 seconds
      onUpdate: (updatedShipment) => {
        console.log('Shipment status updated:', updatedShipment.status);
        setShipment(updatedShipment);
      },
      onError: (error) => {
        console.error('Error monitoring shipment:', error);
      }
    });
    
    // Clean up monitoring when component unmounts
    return () => {
      if (monitorIdRef.current) {
        shipmentMonitorService.stopMonitoring(monitorIdRef.current);
      }
    };
  }, [shipmentId]);
  
  // Handle screen focus/blur to optimize monitoring
  useFocusEffect(
    React.useCallback(() => {
      // Screen is focused, ensure monitoring is active
      if (monitorIdRef.current) {
        // Update to more frequent polling when screen is in focus
        shipmentMonitorService.updateInterval(monitorIdRef.current, 15000); // Poll every 15 seconds when in focus
      }
      
      return () => {
        // Screen is blurred, reduce polling frequency
        if (monitorIdRef.current) {
          shipmentMonitorService.updateInterval(monitorIdRef.current, 60000); // Poll every 60 seconds when not in focus
        }
      };
    }, [])
  );

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchShipmentDetails();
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
  };

  // Get status label
  const getStatusLabel = (status: string) => {
    switch (status) {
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
        return status;
    }
  };

  // Calculate ETA and delay information
  const getETAInfo = () => {
    if (!shipment) return { eta: 'N/A', delay: false, delayMinutes: 0 };
    
    const now = new Date();
    const eta = new Date(shipment.estimatedDelivery);
    
    // Mock delay for demonstration
    const mockDelay = shipment.status === 'IN_TRANSIT' ? 25 : 0;
    
    return {
      eta: formatDate(shipment.estimatedDelivery),
      delay: mockDelay > 0,
      delayMinutes: mockDelay
    };
  };

  // Mock data for development (remove in production)
  useEffect(() => {
    // Simulate API response with mock data
    const mockShipment: Shipment = {
      id: shipmentId,
      bookingReference: 'SHP-10045',
      status: 'IN_TRANSIT',
      originCity: 'Los Angeles',
      originState: 'CA',
      destinationCity: 'San Francisco',
      destinationState: 'CA',
      pickupAddress: '123 Main St, Los Angeles, CA',
      deliveryAddress: '456 Market St, San Francisco, CA',
      description: 'Electronics and Computer Equipment - 5 pallets',
      pickupDate: '2025-07-22T08:00:00Z',
      estimatedDelivery: '2025-07-23T16:00:00Z',
      carrierId: 101,
      carrierName: 'FastFreight Logistics',
      tripId: 201,
      currentLatitude: 36.7783,
      currentLongitude: -119.4179,
      lastLocationUpdate: '2025-07-22T14:30:00Z',
      trackingEnabled: true,
      statusHistory: [
        { id: 1, status: 'PENDING', timestamp: '2025-07-20T10:00:00Z' },
        { id: 2, status: 'PICKED_UP', timestamp: '2025-07-22T08:15:00Z', location: { latitude: 34.0522, longitude: -118.2437 } },
        { id: 3, status: 'IN_TRANSIT', timestamp: '2025-07-22T08:30:00Z', location: { latitude: 34.0522, longitude: -118.2437 } },
      ],
    };
    
    setShipment(mockShipment);
    setLoading(false);
    setRefreshing(false);
  }, [shipmentId]);

  // Render loading state
  if (loading && !shipment) {
    return (
      <Screen loading={true}>
        <View />
      </Screen>
    );
  }

  // Render error state if no shipment data
  if (!shipment) {
    return (
      <Screen>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={colors.status.error} />
          <Typography variant="h5" style={styles.errorText}>
            Shipment not found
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

  const etaInfo = getETAInfo();

  return (
    <Screen
      scrollable={true}
      refreshing={refreshing}
      onRefresh={handleRefresh}
    >
      {/* Shipment Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Typography variant="h4" style={styles.bookingReference}>
            {shipment.bookingReference}
          </Typography>
          <Typography variant="body1" style={styles.routeText}>
            {shipment.originCity}, {shipment.originState} to {shipment.destinationCity}, {shipment.destinationState}
          </Typography>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(shipment.status) }]}>
          <Typography variant="body2" style={styles.statusText}>
            {getStatusLabel(shipment.status)}
          </Typography>
        </View>
      </View>

      {/* Shipment Details */}
      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={20} color={colors.text.secondary} />
            <View style={styles.detailTextContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Pickup Date
              </Typography>
              <Typography variant="body2">
                {formatDate(shipment.pickupDate)}
              </Typography>
            </View>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="time-outline" size={20} color={colors.text.secondary} />
            <View style={styles.detailTextContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Estimated Delivery
              </Typography>
              <Typography variant="body2">
                {formatDate(shipment.estimatedDelivery)}
              </Typography>
            </View>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="business-outline" size={20} color={colors.text.secondary} />
            <View style={styles.detailTextContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Carrier
              </Typography>
              <Typography variant="body2">
                {shipment.carrierName}
              </Typography>
            </View>
          </View>
        </View>
        {shipment.lastLocationUpdate && (
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Ionicons name="location-outline" size={20} color={colors.primary.main} />
              <View style={styles.detailTextContainer}>
                <Typography variant="caption" color={colors.text.secondary}>
                  Last Update
                </Typography>
                <Typography variant="body2" color={colors.primary.main}>
                  {new Date(shipment.lastLocationUpdate).toLocaleTimeString()}
                </Typography>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* ETA and Delay Information */}
      <View style={styles.etaContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Delivery Information
        </Typography>
        <View style={styles.etaContent}>
          <View style={styles.etaItem}>
            <Ionicons 
              name="time-outline" 
              size={24} 
              color={etaInfo.delay ? colors.status.error : colors.status.success} 
            />
            <View style={styles.etaTextContainer}>
              <Typography variant="caption" color={colors.text.secondary}>
                Estimated Time of Arrival
              </Typography>
              <Typography 
                variant="h6" 
                color={etaInfo.delay ? colors.status.error : colors.status.success}
              >
                {etaInfo.eta}
              </Typography>
            </View>
          </View>
          
          {etaInfo.delay && (
            <View style={styles.delayContainer}>
              <Ionicons name="alert-circle-outline" size={20} color={colors.status.error} />
              <Typography variant="body2" color={colors.status.error} style={styles.delayText}>
                Delayed by approximately {etaInfo.delayMinutes} minutes
              </Typography>
            </View>
          )}
        </View>
      </View>

      {/* Live Tracking Map */}
      <View style={styles.mapContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Live Tracking
        </Typography>
        {shipment.currentLatitude && shipment.currentLongitude ? (
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: shipment.currentLatitude,
              longitude: shipment.currentLongitude,
              latitudeDelta: 0.5,
              longitudeDelta: 0.5,
            }}
          >
            {/* Origin Marker */}
            <Marker
              coordinate={{
                latitude: shipment.currentLatitude - 0.2, // Mock origin for demo
                longitude: shipment.currentLongitude - 0.2,
              }}
              title={`${shipment.originCity}, ${shipment.originState}`}
              description="Origin"
              pinColor={colors.status.info}
            />
            
            {/* Current Location Marker */}
            <Marker
              coordinate={{
                latitude: shipment.currentLatitude,
                longitude: shipment.currentLongitude,
              }}
              title="Current Location"
              description={`Last updated: ${new Date(shipment.lastLocationUpdate || '').toLocaleTimeString()}`}
              pinColor={colors.status.warning}
            >
              <View style={styles.currentLocationMarker}>
                <Ionicons name="navigate" size={24} color={colors.neutral.white} />
              </View>
            </Marker>
            
            {/* Destination Marker */}
            <Marker
              coordinate={{
                latitude: shipment.currentLatitude + 0.2, // Mock destination for demo
                longitude: shipment.currentLongitude + 0.2,
              }}
              title={`${shipment.destinationCity}, ${shipment.destinationState}`}
              description="Destination"
              pinColor={colors.status.success}
            />
            
            {/* Route Line */}
            <Polyline
              coordinates={[
                { latitude: shipment.currentLatitude - 0.2, longitude: shipment.currentLongitude - 0.2 }, // Origin
                { latitude: shipment.currentLatitude, longitude: shipment.currentLongitude }, // Current
                { latitude: shipment.currentLatitude + 0.2, longitude: shipment.currentLongitude + 0.2 }, // Destination
              ]}
              strokeColor={colors.primary.main}
              strokeWidth={3}
            />
          </MapView>
        ) : (
          <View style={styles.noMapContainer}>
            <Ionicons name="map-outline" size={48} color={colors.text.secondary} />
            <Typography variant="body2" color={colors.text.secondary} style={styles.noMapText}>
              Live tracking data not available
            </Typography>
          </View>
        )}
      </View>

      {/* Status History Timeline */}
      <View style={styles.timelineContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Status History
        </Typography>
        {shipment.statusHistory.map((status, index) => (
          <View key={status.id} style={styles.timelineItem}>
            <View style={styles.timelineIconContainer}>
              <View 
                style={[
                  styles.timelineIcon, 
                  { backgroundColor: getStatusColor(status.status) }
                ]}
              />
              {index < shipment.statusHistory.length - 1 && (
                <View style={styles.timelineLine} />
              )}
            </View>
            <View style={styles.timelineContent}>
              <Typography variant="body1" style={styles.timelineTitle}>
                {getStatusLabel(status.status)}
              </Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                {formatDate(status.timestamp)}
              </Typography>
              {status.notes && (
                <Typography variant="body2" style={styles.timelineNotes}>
                  {status.notes}
                </Typography>
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Shipment Details */}
      <View style={styles.shipmentDetailsContainer}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Shipment Details
        </Typography>
        
        <View style={styles.shipmentDetailItem}>
          <Typography variant="caption" color={colors.text.secondary}>
            Description
          </Typography>
          <Typography variant="body2">
            {shipment.description}
          </Typography>
        </View>
        
        <Divider marginVertical="sm" />
        
        <View style={styles.shipmentDetailItem}>
          <Typography variant="caption" color={colors.text.secondary}>
            Pickup Address
          </Typography>
          <Typography variant="body2">
            {shipment.pickupAddress}
          </Typography>
        </View>
        
        <Divider marginVertical="sm" />
        
        <View style={styles.shipmentDetailItem}>
          <Typography variant="caption" color={colors.text.secondary}>
            Delivery Address
          </Typography>
          <Typography variant="body2">
            {shipment.deliveryAddress}
          </Typography>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <Button
          title="Contact Carrier"
          variant="outline"
          onPress={() => Alert.alert('Coming Soon', 'Messaging functionality will be implemented in a future task.')}
          style={styles.actionButton}
          icon="chatbubble-outline"
        />
        <Button
          title="Share Tracking"
          variant="outline"
          onPress={() => Alert.alert('Coming Soon', 'Sharing functionality will be implemented in a future task.')}
          style={styles.actionButton}
          icon="share-outline"
        />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  headerContent: {
    flex: 1,
    marginRight: spacing.sm,
  },
  bookingReference: {
    fontWeight: 'bold',
    marginBottom: spacing.xs,
  },
  routeText: {
    color: colors.text.secondary,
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
  etaContainer: {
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
  etaContent: {
    marginTop: spacing.xs,
  },
  etaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  etaTextContainer: {
    marginLeft: spacing.sm,
  },
  delayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.errorLight,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  delayText: {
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
  timelineContainer: {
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
  timelineItem: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  timelineIconContainer: {
    alignItems: 'center',
    width: 24,
    marginRight: spacing.sm,
  },
  timelineIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.neutral.border,
    marginTop: 4,
    marginBottom: -spacing.md,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontWeight: 'bold',
  },
  timelineNotes: {
    marginTop: spacing.xs,
  },
  shipmentDetailsContainer: {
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
  shipmentDetailItem: {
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
});

export default ShipmentDetailScreen;