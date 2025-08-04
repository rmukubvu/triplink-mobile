import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '../ui/Typography';
import { Divider } from '../ui/Divider';
import LocationMilestoneService, { Milestone } from '../../services/location/locationMilestone.service';
import { colors, spacing, borderRadius } from '../../theme/theme';

interface MilestoneListProps {
  tripId: number;
}

const MilestoneList: React.FC<MilestoneListProps> = ({ tripId }) => {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  
  useEffect(() => {
    // Load milestones for this trip
    const loadMilestones = async () => {
      await LocationMilestoneService.initializeTripMilestones(tripId);
      const tripMilestones = LocationMilestoneService.getMilestones(tripId);
      setMilestones(tripMilestones);
    };
    
    loadMilestones();
    
    // Set up interval to refresh milestones
    const interval = setInterval(() => {
      const tripMilestones = LocationMilestoneService.getMilestones(tripId);
      setMilestones(tripMilestones);
    }, 10000); // Refresh every 10 seconds
    
    return () => clearInterval(interval);
  }, [tripId]);
  
  const renderMilestone = ({ item }: { item: Milestone }) => {
    const isReached = item.status === 'REACHED';
    
    return (
      <View style={styles.milestoneItem}>
        <View style={[styles.milestoneIcon, isReached ? styles.milestoneIconReached : {}]}>
          <Ionicons 
            name={isReached ? "checkmark" : "location-outline"} 
            size={16} 
            color={isReached ? colors.neutral.white : colors.text.secondary} 
          />
        </View>
        
        <View style={styles.milestoneContent}>
          <Typography variant="body1" style={isReached ? styles.milestoneNameReached : {}}>
            {item.name}
          </Typography>
          
          {item.description && (
            <Typography variant="caption" color={colors.text.secondary}>
              {item.description}
            </Typography>
          )}
          
          {isReached && item.timestamp && (
            <Typography variant="caption" color={colors.status.success}>
              Reached at {new Date(item.timestamp).toLocaleTimeString()}
            </Typography>
          )}
        </View>
        
        {item.triggersStatusUpdate && (
          <View style={styles.statusBadge}>
            <Typography variant="caption" style={styles.statusText}>
              {item.newStatus}
            </Typography>
          </View>
        )}
      </View>
    );
  };
  
  if (milestones.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Typography variant="body2" color={colors.text.secondary}>
          No milestones available for this trip.
        </Typography>
      </View>
    );
  }
  
  return (
    <FlatList
      data={milestones}
      renderItem={renderMilestone}
      keyExtractor={(item) => item.id}
      ItemSeparatorComponent={() => <Divider marginVertical="xs" />}
      style={styles.container}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.sm,
  },
  milestoneIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.neutral.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  milestoneIconReached: {
    backgroundColor: colors.status.success,
  },
  milestoneContent: {
    flex: 1,
  },
  milestoneNameReached: {
    textDecorationLine: 'line-through',
  },
  statusBadge: {
    backgroundColor: colors.primary.main,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs / 2,
    borderRadius: borderRadius.sm,
    marginLeft: spacing.sm,
  },
  statusText: {
    color: colors.neutral.white,
    fontSize: 10,
  },
});

export default MilestoneList;