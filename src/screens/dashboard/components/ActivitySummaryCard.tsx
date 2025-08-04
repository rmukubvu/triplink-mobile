import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Typography, Badge } from '../../../components/ui';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../../../theme/theme';

interface ActivitySummaryCardProps {
  title: string;
  count: number;
  icon: string;
  status?: 'active' | 'pending' | 'completed' | 'delayed';
  onPress?: () => void;
}

export const ActivitySummaryCard: React.FC<ActivitySummaryCardProps> = ({
  title,
  count,
  icon,
  status = 'active',
  onPress,
}) => {
  const getBadgeVariant = () => {
    switch (status) {
      case 'active':
        return 'success';
      case 'pending':
        return 'warning';
      case 'completed':
        return 'primary';
      case 'delayed':
        return 'error';
      default:
        return 'default';
    }
  };

  const getBadgeLabel = () => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <Card variant="elevated" style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <Ionicons name={icon as any} size={24} color={colors.primary.main} />
        <Badge 
          label={getBadgeLabel()} 
          variant={getBadgeVariant()} 
          size="small" 
          style={styles.badge} 
        />
      </View>
      <Typography variant="h2" color={colors.primary.main} style={styles.value}>
        {count}
      </Typography>
      <Typography variant="body2" color={colors.text.secondary}>
        {title}
      </Typography>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    marginHorizontal: spacing.xs / 2,
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  badge: {
    alignSelf: 'flex-start',
  },
  value: {
    marginBottom: spacing.xs / 2,
  },
});