import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, Modal } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/layout/Screen';
import { Typography } from '../../components/ui/Typography';
import { Button } from '../../components/ui/Button';
import { Divider } from '../../components/ui/Divider';
import { ShipmentCard } from './components/ShipmentCard';
import { shipmentService, Shipment, ShipmentFilters } from '../../services/shipment/shipment.service';
import { colors, spacing, borderRadius } from '../../theme/theme';
import { TrackingStackParamList } from '../../navigation/types';
import { isOnline } from '../../services/api.service';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import { MemoizedOptimizedFlatList } from '../../utils/performance/optimizedList';
import { performanceMonitor } from '../../utils/performance/performanceMonitor';

type ShipmentListScreenNavigationProp = NativeStackNavigationProp<TrackingStackParamList, 'ShipmentList'>;

export const ShipmentListScreen = () => {
  const navigation = useNavigation<ShipmentListScreenNavigationProp>();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<ShipmentFilters>({
    sortBy: 'estimatedDelivery',
    sortOrder: 'asc',
  });
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempFilters, setTempFilters] = useState<ShipmentFilters>({ ...filters });
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const cacheState = useAppSelector(state => state.cache);

  // Check network status
  const checkNetworkStatus = useCallback(async () => {
    const online = await isOnline();
    setIsOffline(!online);
  }, []);

  // Fetch shipments with current filters
  const fetchShipments = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      await checkNetworkStatus();
      
      const shipmentsData = await shipmentService.getShipments({
        ...filters,
        search: searchQuery,
      }, forceRefresh);
      
      setShipments(shipmentsData);
    } catch (error) {
      console.error('Failed to fetch shipments:', error);
      // In a real app, you would show an error message to the user
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters, searchQuery, checkNetworkStatus]);

  // Initial fetch
  useEffect(() => {
    fetchShipments();
  }, [fetchShipments]);

  // Handle pull-to-refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchShipments(true); // Force refresh from network
    setLastUpdated(new Date());
  };

  // Navigate to shipment details
  const handleShipmentPress = (shipmentId: number) => {
    navigation.navigate('ShipmentDetail', { shipmentId });
  };

  // Apply filters and close modal
  const applyFilters = () => {
    setFilters({ ...tempFilters });
    setShowFilterModal(false);
  };

  // Reset filters to default
  const resetFilters = () => {
    const defaultFilters: ShipmentFilters = {
      sortBy: 'estimatedDelivery',
      sortOrder: 'asc',
    };
    setTempFilters(defaultFilters);
  };

  // Filter button for header
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => setShowFilterModal(true)}>
          <Ionicons name="options-outline" size={24} color={colors.primary.main} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  // Mock data for development (remove in production)
  const mockShipments: Shipment[] = [
    {
      id: 1,
      bookingReference: 'SHP-10045',
      status: 'IN_TRANSIT',
      originCity: 'Los Angeles',
      originState: 'CA',
      destinationCity: 'San Francisco',
      destinationState: 'CA',
      pickupAddress: '123 Main St, Los Angeles, CA',
      deliveryAddress: '456 Market St, San Francisco, CA',
      description: 'Electronics and Computer Equipment',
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
        { id: 2, status: 'PICKED_UP', timestamp: '2025-07-22T08:15:00Z' },
        { id: 3, status: 'IN_TRANSIT', timestamp: '2025-07-22T08:30:00Z' },
      ],
    },
    {
      id: 2,
      bookingReference: 'SHP-10046',
      status: 'PENDING',
      originCity: 'Seattle',
      originState: 'WA',
      destinationCity: 'Portland',
      destinationState: 'OR',
      pickupAddress: '789 Pine St, Seattle, WA',
      deliveryAddress: '101 Oak St, Portland, OR',
      description: 'Office Furniture',
      pickupDate: '2025-07-25T09:00:00Z',
      estimatedDelivery: '2025-07-25T16:00:00Z',
      carrierId: 102,
      carrierName: 'Northwest Carriers',
      tripId: 202,
      trackingEnabled: true,
      statusHistory: [
        { id: 4, status: 'PENDING', timestamp: '2025-07-21T14:00:00Z' },
      ],
    },
    {
      id: 3,
      bookingReference: 'SHP-10047',
      status: 'DELIVERED',
      originCity: 'Denver',
      originState: 'CO',
      destinationCity: 'Salt Lake City',
      destinationState: 'UT',
      pickupAddress: '222 Mountain Rd, Denver, CO',
      deliveryAddress: '333 Lake Ave, Salt Lake City, UT',
      description: 'Construction Materials',
      pickupDate: '2025-07-18T07:00:00Z',
      estimatedDelivery: '2025-07-19T15:00:00Z',
      actualDelivery: '2025-07-19T14:30:00Z',
      carrierId: 103,
      carrierName: 'Mountain Express',
      tripId: 203,
      trackingEnabled: false,
      statusHistory: [
        { id: 5, status: 'PENDING', timestamp: '2025-07-17T09:00:00Z' },
        { id: 6, status: 'PICKED_UP', timestamp: '2025-07-18T07:15:00Z' },
        { id: 7, status: 'IN_TRANSIT', timestamp: '2025-07-18T07:45:00Z' },
        { id: 8, status: 'DELIVERED', timestamp: '2025-07-19T14:30:00Z' },
      ],
    },
  ];

  // Use mock data for development (remove in production)
  useEffect(() => {
    performanceMonitor.startMeasure('shipmentList-loadData');
    setShipments(mockShipments);
    setLoading(false);
    setRefreshing(false);
    setLastUpdated(new Date());
    const duration = performanceMonitor.endMeasure('shipmentList-loadData');
    if (duration) {
      console.log(`Shipment list data loaded in ${duration.toFixed(2)}ms`);
    }
  }, []);
  
  // Check network status periodically
  useEffect(() => {
    const checkNetworkInterval = setInterval(() => {
      checkNetworkStatus();
    }, 30000); // Check every 30 seconds
    
    return () => clearInterval(checkNetworkInterval);
  }, [checkNetworkStatus]);

  // Set up periodic refresh (every 60 seconds)
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (!refreshing) {
        console.log('Auto-refreshing shipment list');
        fetchShipments(false); // Use cache if available and not expired
        setLastUpdated(new Date());
      }
    }, 60000); // 60 seconds
    
    return () => clearInterval(intervalId);
  }, [refreshing, fetchShipments]);

  return (
    <Screen
      scrollable={false}
      loading={loading && !refreshing}
      padding={false}
    >
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search-outline" size={20} color={colors.text.secondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search shipments..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            onSubmitEditing={() => fetchShipments()}
            clearButtonMode="while-editing"
          />
        </View>
        <View style={styles.statusContainer}>
        {isOffline && (
          <View style={styles.offlineIndicator}>
            <Ionicons name="cloud-offline-outline" size={16} color={colors.error.main} />
            <Typography variant="caption" color={colors.error.main} style={styles.offlineText}>
              Offline Mode
            </Typography>
          </View>
        )}
        {lastUpdated && (
          <Typography variant="caption" color={colors.text.secondary} style={styles.lastUpdatedText}>
            Last updated: {lastUpdated.toLocaleTimeString()}
          </Typography>
        )}
      </View>
      </View>

      {/* Shipment List */}
      <MemoizedOptimizedFlatList
        name="ShipmentList"
        data={shipments}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => <ShipmentCard shipment={item} onPress={handleShipmentPress} />}
        contentContainerStyle={styles.listContent}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        itemHeight={120} // Approximate height of ShipmentCard
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={64} color={colors.text.secondary} />
              <Typography variant="h5" color={colors.text.secondary} style={styles.emptyText}>
                No shipments found
              </Typography>
              <Typography variant="body2" color={colors.text.secondary} style={styles.emptySubtext}>
                Try adjusting your filters or search
              </Typography>
            </View>
          ) : null
        }
      />

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Typography variant="h4">Filter Shipments</Typography>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close-outline" size={24} color={colors.text.primary} />
              </TouchableOpacity>
            </View>
            
            <Divider marginVertical="md" />
            
            {/* Status Filter */}
            <View style={styles.filterSection}>
              <Typography variant="h5" style={styles.filterTitle}>Status</Typography>
              <View style={styles.filterOptions}>
                {['ALL', 'PENDING', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.filterChip,
                      tempFilters.status === status || (status === 'ALL' && !tempFilters.status)
                        ? styles.filterChipSelected
                        : null,
                    ]}
                    onPress={() => setTempFilters({
                      ...tempFilters,
                      status: status === 'ALL' ? undefined : status,
                    })}
                  >
                    <Typography
                      variant="body2"
                      style={[
                        tempFilters.status === status || (status === 'ALL' && !tempFilters.status)
                          ? styles.filterChipTextSelected
                          : null,
                      ]}
                    >
                      {status === 'ALL' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase().replace('_', ' ')}
                    </Typography>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            {/* Sort By Filter */}
            <View style={styles.filterSection}>
              <Typography variant="h5" style={styles.filterTitle}>Sort By</Typography>
              <View style={styles.filterOptions}>
                {[
                  { value: 'pickupDate', label: 'Pickup Date' },
                  { value: 'estimatedDelivery', label: 'Delivery Date' },
                  { value: 'status', label: 'Status' },
                ].map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.filterChip,
                      tempFilters.sortBy === option.value ? styles.filterChipSelected : null,
                    ]}
                    onPress={() => setTempFilters({
                      ...tempFilters,
                      sortBy: option.value as 'pickupDate' | 'estimatedDelivery' | 'status',
                    })}
                  >
                    <Typography
                      variant="body2"
                      style={[
                        tempFilters.sortBy === option.value ? styles.filterChipTextSelected : null,
                      ]}
                    >
                      {option.label}
                    </Typography>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            {/* Sort Order Filter */}
            <View style={styles.filterSection}>
              <Typography variant="h5" style={styles.filterTitle}>Sort Order</Typography>
              <View style={styles.filterOptions}>
                {[
                  { value: 'asc', label: 'Ascending', icon: 'arrow-up-outline' },
                  { value: 'desc', label: 'Descending', icon: 'arrow-down-outline' },
                ].map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.filterChip,
                      tempFilters.sortOrder === option.value ? styles.filterChipSelected : null,
                    ]}
                    onPress={() => setTempFilters({
                      ...tempFilters,
                      sortOrder: option.value as 'asc' | 'desc',
                    })}
                  >
                    <Ionicons
                      name={option.icon as any}
                      size={16}
                      color={tempFilters.sortOrder === option.value ? colors.primary.contrast : colors.text.primary}
                      style={styles.filterChipIcon}
                    />
                    <Typography
                      variant="body2"
                      style={[
                        tempFilters.sortOrder === option.value ? styles.filterChipTextSelected : null,
                      ]}
                    >
                      {option.label}
                    </Typography>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            <View style={styles.modalFooter}>
              <Button
                title="Reset"
                variant="outline"
                onPress={resetFilters}
                style={styles.footerButton}
              />
              <Button
                title="Apply Filters"
                onPress={applyFilters}
                style={styles.footerButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  searchContainer: {
    padding: spacing.md,
    backgroundColor: colors.neutral.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.background,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
  },
  searchIcon: {
    marginRight: spacing.xs,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: colors.text.primary,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error.light,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginRight: spacing.sm,
  },
  offlineText: {
    marginLeft: 4,
    fontSize: 12,
  },
  lastUpdatedText: {
    textAlign: 'center',
    fontSize: 12,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    marginTop: spacing.md,
  },
  emptySubtext: {
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: colors.neutral.white,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    padding: spacing.lg,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterSection: {
    marginBottom: spacing.lg,
  },
  filterTitle: {
    marginBottom: spacing.sm,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.background,
    borderRadius: borderRadius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
  },
  filterChipSelected: {
    backgroundColor: colors.primary.main,
  },
  filterChipTextSelected: {
    color: colors.primary.contrast,
  },
  filterChipIcon: {
    marginRight: spacing.xs / 2,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  footerButton: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
});