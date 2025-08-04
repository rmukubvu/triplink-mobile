import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen } from '../../components/layout/Screen';
import { Card, Typography, Divider, LoadingIndicator } from '../../components/ui/index';
import { ActivitySummaryCard } from './components/ActivitySummaryCard';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../../theme/theme';
import { useAppSelector } from '../../state/hooks/useAppSelector';

// Mock data types
interface Notification {
  id: string;
  title: string;
  timestamp: string;
  type: 'warning' | 'success' | 'info' | 'error';
  read: boolean;
}

interface DashboardData {
  activeTrips: number;
  pendingShipments: number;
  completedDeliveries: number;
  notifications: Notification[];
}

const DashboardScreen = () => {
  const navigation = useNavigation();
  const { user } = useAppSelector(state => state.auth);
  
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    activeTrips: 3,
    pendingShipments: 5,
    completedDeliveries: 12,
    notifications: [
      {
        id: '1',
        title: 'Trip #1234 is delayed',
        timestamp: '2 hours ago',
        type: 'warning',
        read: false
      },
      {
        id: '2',
        title: 'Shipment #5678 delivered successfully',
        timestamp: 'Yesterday',
        type: 'success',
        read: false
      },
      {
        id: '3',
        title: 'New message from Acme Logistics',
        timestamp: 'Yesterday',
        type: 'info',
        read: true
      }
    ]
  });
  
  // Simulate fetching dashboard data
  useEffect(() => {
    fetchDashboardData();
  }, []);
  
  const fetchDashboardData = async () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      // Data would normally come from an API
      setLoading(false);
    }, 1000);
  };
  
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };
  
  const navigateToTrips = () => {
    navigation.navigate('Trips');
  };
  
  const navigateToTracking = () => {
    navigation.navigate('Tracking');
  };
  
  const navigateToMessages = () => {
    navigation.navigate('Messages');
  };
  
  const navigateToNotifications = () => {
    // This would navigate to a notifications screen
  };
  
  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'newTrip':
        navigation.navigate('Trips', { screen: 'AddTrip' });
        break;
      case 'trackShipment':
        navigation.navigate('Tracking');
        break;
      case 'newMessage':
        navigation.navigate('Messages', { screen: 'NewMessage' });
        break;
      case 'reports':
        // Navigate to reports screen
        break;
      default:
        break;
    }
  };
  
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return <Ionicons name="alert-circle-outline" size={24} color={colors.status.warning} />;
      case 'success':
        return <Ionicons name="checkmark-circle-outline" size={24} color={colors.status.success} />;
      case 'info':
        return <Ionicons name="information-circle-outline" size={24} color={colors.status.info} />;
      case 'error':
        return <Ionicons name="close-circle-outline" size={24} color={colors.status.error} />;
      default:
        return <Ionicons name="notifications-outline" size={24} color={colors.text.secondary} />;
    }
  };

  // Get current date
  const getCurrentDate = () => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    const now = new Date();
    const day = days[now.getDay()];
    const month = months[now.getMonth()];
    const date = now.getDate();
    const year = now.getFullYear();
    
    return `${day}, ${month} ${date}, ${year}`;
  };

  if (loading && !refreshing) {
    return <LoadingIndicator fullScreen text="Loading dashboard..." />;
  }

  return (
    <Screen 
      scrollable 
      refreshing={refreshing}
      onRefresh={handleRefresh}
    >
      {/* Welcome Section */}
      <View style={styles.welcomeSection}>
        <Typography variant="h3" style={styles.welcomeText}>
          Welcome back, {user?.firstName || 'User'}
        </Typography>
        <Typography variant="body2" color={colors.text.secondary}>
          {getCurrentDate()}
        </Typography>
      </View>
      
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <ActivitySummaryCard
          title="Active Trips"
          count={dashboardData.activeTrips}
          icon="car-outline"
          status="active"
          onPress={navigateToTrips}
        />
        
        <ActivitySummaryCard
          title="Pending Shipments"
          count={dashboardData.pendingShipments}
          icon="cube-outline"
          status="pending"
          onPress={navigateToTracking}
        />
      </View>
      
      <View style={styles.summaryContainer}>
        <ActivitySummaryCard
          title="Completed Deliveries"
          count={dashboardData.completedDeliveries}
          icon="checkmark-circle-outline"
          status="completed"
          onPress={navigateToTrips}
        />
        
        <ActivitySummaryCard
          title="Unread Messages"
          count={2}
          icon="chatbubble-outline"
          status="active"
          onPress={navigateToMessages}
        />
      </View>
      
      {/* Notifications Section */}
      <Card variant="elevated" style={styles.notificationCard}>
        <View style={styles.cardHeader}>
          <Typography variant="h5">Recent Notifications</Typography>
          <TouchableOpacity onPress={navigateToNotifications}>
            <Typography variant="button" color={colors.primary.main}>
              View All
            </Typography>
          </TouchableOpacity>
        </View>
        
        <Divider marginVertical="sm" />
        
        {dashboardData.notifications.length > 0 ? (
          dashboardData.notifications.map((notification, index) => (
            <React.Fragment key={notification.id}>
              <View style={styles.notificationItem}>
                <View style={styles.notificationIcon}>
                  {getNotificationIcon(notification.type)}
                </View>
                <View style={styles.notificationContent}>
                  <Typography 
                    variant="body2" 
                    style={[
                      styles.notificationTitle,
                      !notification.read && styles.unreadNotification
                    ]}
                  >
                    {notification.title}
                  </Typography>
                  <Typography variant="caption" color={colors.text.secondary}>
                    {notification.timestamp}
                  </Typography>
                </View>
                {!notification.read && (
                  <View style={styles.unreadIndicator} />
                )}
              </View>
              {index < dashboardData.notifications.length - 1 && (
                <Divider marginVertical="xs" />
              )}
            </React.Fragment>
          ))
        ) : (
          <Typography 
            variant="body2" 
            color={colors.text.secondary}
            align="center"
            style={styles.emptyState}
          >
            No new notifications
          </Typography>
        )}
      </Card>
      
      {/* Quick Actions */}
      <Card variant="outlined" style={styles.actionsCard}>
        <Typography variant="h5" style={styles.actionsTitle}>
          Quick Actions
        </Typography>
        
        <View style={styles.actionsGrid}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleQuickAction('newTrip')}
          >
            <View style={styles.actionIconContainer}>
              <Ionicons name="add-circle-outline" size={24} color={colors.primary.main} />
            </View>
            <Typography variant="caption" align="center">
              New Trip
            </Typography>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleQuickAction('trackShipment')}
          >
            <View style={styles.actionIconContainer}>
              <Ionicons name="search-outline" size={24} color={colors.primary.main} />
            </View>
            <Typography variant="caption" align="center">
              Track Shipment
            </Typography>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleQuickAction('newMessage')}
          >
            <View style={styles.actionIconContainer}>
              <Ionicons name="chatbubble-outline" size={24} color={colors.primary.main} />
            </View>
            <Typography variant="caption" align="center">
              New Message
            </Typography>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleQuickAction('reports')}
          >
            <View style={styles.actionIconContainer}>
              <Ionicons name="document-text-outline" size={24} color={colors.primary.main} />
            </View>
            <Typography variant="caption" align="center">
              Reports
            </Typography>
          </TouchableOpacity>
        </View>
      </Card>
    </Screen>
  );
};

const styles = StyleSheet.create({
  welcomeSection: {
    marginBottom: spacing.md,
  },
  welcomeText: {
    marginBottom: spacing.xs / 2,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  notificationCard: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  notificationIcon: {
    marginRight: spacing.sm,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    marginBottom: spacing.xs / 2,
  },
  unreadNotification: {
    fontWeight: '600',
  },
  unreadIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary.main,
    marginLeft: spacing.sm,
  },
  emptyState: {
    paddingVertical: spacing.md,
  },
  actionsCard: {
    marginBottom: spacing.lg,
  },
  actionsTitle: {
    marginBottom: spacing.sm,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  actionButton: {
    width: '48%',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  actionIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.neutral.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
});

export default DashboardScreen;