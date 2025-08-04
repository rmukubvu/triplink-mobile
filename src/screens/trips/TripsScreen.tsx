import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/layout/Screen';
import { Typography } from '../../components/ui/Typography';
import { Button } from '../../components/ui/Button';
import { Divider } from '../../components/ui/Divider';
import { TripCard } from './components/TripCard';
import { tripService, Trip, TripFilters } from '../../services/trip/trip.service';
import { colors, spacing, borderRadius } from '../../theme/theme';
import { TripsStackParamList } from '../../navigation/types';
import { MemoizedOptimizedFlatList } from '../../utils/performance/optimizedList';
import { performanceMonitor } from '../../utils/performance/performanceMonitor';

type TripsScreenNavigationProp = NativeStackNavigationProp<TripsStackParamList, 'TripsMain'>;

export const TripsScreen = () => {
  const navigation = useNavigation<TripsScreenNavigationProp>();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<TripFilters>({
    sortBy: 'departureDate',
    sortOrder: 'asc',
  });
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempFilters, setTempFilters] = useState<TripFilters>({ ...filters });

  // Fetch trips with current filters
  const fetchTrips = useCallback(async () => {
    try {
      setLoading(true);
      const tripsData = await tripService.getTrips({
        ...filters,
        search: searchQuery,
      });
      setTrips(tripsData);
    } catch (error) {
      console.error('Failed to fetch trips:', error);
      // In a real app, you would show an error message to the user
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters, searchQuery]);

  // Initial fetch
  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  // Handle pull-to-refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchTrips();
  };

  // Navigate to trip details
  const handleTripPress = (tripId: number) => {
    navigation.navigate('TripDetail', { tripId });
  };

  // Apply filters and close modal
  const applyFilters = () => {
    setFilters({ ...tempFilters });
    setShowFilterModal(false);
  };

  // Reset filters to default
  const resetFilters = () => {
    const defaultFilters: TripFilters = {
      sortBy: 'departureDate',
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
  const mockTrips: Trip[] = [
    {
      id: 1,
      status: 'SCHEDULED',
      originCity: 'Los Angeles',
      originState: 'CA',
      destinationCity: 'San Francisco',
      destinationState: 'CA',
      departureDate: '2025-07-25T08:00:00Z',
      estimatedArrival: '2025-07-25T16:00:00Z',
      trackingEnabled: true,
      loads: [{ id: 101, bookingReference: 'BK-101', status: 'CONFIRMED', shipperId: 201, pickupAddress: '123 Main St', deliveryAddress: '456 Market St', description: 'Electronics' }],
    },
    {
      id: 2,
      status: 'IN_TRANSIT',
      originCity: 'Seattle',
      originState: 'WA',
      destinationCity: 'Portland',
      destinationState: 'OR',
      departureDate: '2025-07-22T09:00:00Z',
      estimatedArrival: '2025-07-22T14:00:00Z',
      currentLatitude: 47.6062,
      currentLongitude: -122.3321,
      lastLocationUpdate: '2025-07-22T11:30:00Z',
      trackingEnabled: true,
      loads: [
        { id: 102, bookingReference: 'BK-102', status: 'IN_TRANSIT', shipperId: 202, pickupAddress: '789 Pine St', deliveryAddress: '101 Oak St', description: 'Furniture' },
        { id: 103, bookingReference: 'BK-103', status: 'IN_TRANSIT', shipperId: 203, pickupAddress: '555 Cedar St', deliveryAddress: '777 Maple St', description: 'Appliances' },
      ],
    },
    {
      id: 3,
      status: 'COMPLETED',
      originCity: 'Denver',
      originState: 'CO',
      destinationCity: 'Salt Lake City',
      destinationState: 'UT',
      departureDate: '2025-07-18T07:00:00Z',
      estimatedArrival: '2025-07-18T15:00:00Z',
      trackingEnabled: false,
      loads: [{ id: 104, bookingReference: 'BK-104', status: 'DELIVERED', shipperId: 204, pickupAddress: '222 Mountain Rd', deliveryAddress: '333 Lake Ave', description: 'Construction Materials' }],
    },
  ];

  // Use mock data for development (remove in production)
  useEffect(() => {
    performanceMonitor.startMeasure('tripList-loadData');
    setTrips(mockTrips);
    setLoading(false);
    setRefreshing(false);
    const duration = performanceMonitor.endMeasure('tripList-loadData');
    if (duration) {
      console.log(`Trip list data loaded in ${duration.toFixed(2)}ms`);
    }
  }, []);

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
            placeholder="Search trips..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            onSubmitEditing={() => fetchTrips()}
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {/* Trip List */}
      <MemoizedOptimizedFlatList
        name="TripList"
        data={trips}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => <TripCard trip={item} onPress={handleTripPress} />}
        contentContainerStyle={styles.listContent}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        itemHeight={140} // Approximate height of TripCard
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="bus-outline" size={64} color={colors.text.secondary} />
              <Typography variant="h5" color={colors.text.secondary} style={styles.emptyText}>
                No trips found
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
              <Typography variant="h4">Filter Trips</Typography>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close-outline" size={24} color={colors.text.primary} />
              </TouchableOpacity>
            </View>
            
            <Divider marginVertical="md" />
            
            {/* Status Filter */}
            <View style={styles.filterSection}>
              <Typography variant="h5" style={styles.filterTitle}>Status</Typography>
              <View style={styles.filterOptions}>
                {['ALL', 'SCHEDULED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED'].map((status) => (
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
                  { value: 'departureDate', label: 'Departure Date' },
                  { value: 'estimatedArrival', label: 'Arrival Date' },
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
                      sortBy: option.value as 'departureDate' | 'estimatedArrival' | 'status',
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