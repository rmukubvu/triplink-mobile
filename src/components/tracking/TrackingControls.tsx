import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Alert, Platform } from 'react-native';
import { useAppDispatch, useAppSelector } from '../../state/hooks/useAppDispatch';
import {
  selectIsTracking,
  selectCurrentTripId,
  selectTrackingSettings,
  selectLocationPermissions,
  selectTrackingError,
  startTracking,
  stopTracking,
  requestLocationPermissions,
  checkLocationPermissions,
  updateTrackingSettings,
  clearError,
} from '../../state/slices/trackingSlice';
import { Button, Typography } from '../ui';
import LocationPermissionModal from './LocationPermissionModal';

interface TrackingControlsProps {
  tripId?: number;
  onPermissionDenied?: () => void;
}

const TrackingControls: React.FC<TrackingControlsProps> = ({ 
  tripId,
  onPermissionDenied 
}) => {
  const dispatch = useAppDispatch();
  const isTracking = useAppSelector(selectIsTracking);
  const currentTripId = useAppSelector(selectCurrentTripId);
  const settings = useAppSelector(selectTrackingSettings);
  const permissions = useAppSelector(selectLocationPermissions);
  const error = useAppSelector(selectTrackingError);
  
  const [permissionChecked, setPermissionChecked] = useState(false);
  const [showForegroundPermissionModal, setShowForegroundPermissionModal] = useState(false);
  const [showBackgroundPermissionModal, setShowBackgroundPermissionModal] = useState(false);

  // Check permissions on mount
  useEffect(() => {
    const checkPerms = async () => {
      await dispatch(checkLocationPermissions());
      setPermissionChecked(true);
    };
    checkPerms();
  }, [dispatch]);

  // Handle errors
  useEffect(() => {
    if (error) {
      Alert.alert('Tracking Error', error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const handleStartTracking = async () => {
    if (!tripId) {
      Alert.alert('Error', 'No trip ID provided');
      return;
    }

    // Check permissions first
    if (!permissions.foreground) {
      // Show permission modal instead of directly requesting
      setShowForegroundPermissionModal(true);
      return;
    }

    // On Android, check for background permission
    if (Platform.OS === 'android' && !permissions.background) {
      setShowBackgroundPermissionModal(true);
      return;
    }

    // Start tracking
    dispatch(startTracking(tripId));
  };
  
  const handleRequestForegroundPermission = async () => {
    setShowForegroundPermissionModal(false);
    
    const result = await dispatch(requestLocationPermissions());
    if (result.type === requestLocationPermissions.rejected.type) {
      if (onPermissionDenied) {
        onPermissionDenied();
      }
      return;
    }
    
    // If we're on Android and got foreground permission, now ask for background
    if (Platform.OS === 'android') {
      setShowBackgroundPermissionModal(true);
    } else {
      // On iOS, we can start tracking after getting foreground permission
      if (tripId) {
        dispatch(startTracking(tripId));
      }
    }
  };
  
  const handleRequestBackgroundPermission = async () => {
    setShowBackgroundPermissionModal(false);
    
    const result = await dispatch(requestLocationPermissions());
    if (result.type === requestLocationPermissions.rejected.type) {
      // We can still track with just foreground permission
      Alert.alert(
        'Limited Tracking',
        'TripLink will only track your location while the app is open. For continuous tracking, please grant background location permission.',
        [
          { text: 'OK' }
        ]
      );
    }
    
    // Start tracking with whatever permissions we have
    if (tripId) {
      dispatch(startTracking(tripId));
    }
  };

  const handleStopTracking = () => {
    dispatch(stopTracking());
  };

  const renderPermissionStatus = () => {
    if (!permissionChecked) {
      return <Typography variant="body2">Checking permissions...</Typography>;
    }

    if (!permissions.foreground) {
      return (
        <View style={styles.permissionContainer}>
          <Typography variant="body2" style={styles.warningText}>
            Location permission not granted
          </Typography>
          <Button 
            title="Grant Permission" 
            onPress={() => dispatch(requestLocationPermissions())}
            variant="secondary"
            size="small"
          />
        </View>
      );
    }

    if (Platform.OS === 'android' && !permissions.background) {
      return (
        <View style={styles.permissionContainer}>
          <Typography variant="body2" style={styles.warningText}>
            Background location permission not granted
          </Typography>
          <Button 
            title="Grant Permission" 
            onPress={() => dispatch(requestLocationPermissions())}
            variant="secondary"
            size="small"
          />
        </View>
      );
    }

    return null;
  };

  return (
    <View style={styles.container}>
      {renderPermissionStatus()}
      
      <View style={styles.controlsContainer}>
        {isTracking ? (
          <>
            <Typography variant="body1" style={styles.statusText}>
              Location tracking is active
            </Typography>
            <Button
              title="Stop Tracking"
              onPress={handleStopTracking}
              variant="danger"
            />
          </>
        ) : (
          <>
            <Typography variant="body1" style={styles.statusText}>
              Location tracking is inactive
            </Typography>
            <Button
              title="Start Tracking"
              onPress={handleStartTracking}
              variant="primary"
              disabled={!tripId}
            />
          </>
        )}
      </View>
      
      {isTracking && currentTripId && (
        <Typography variant="caption" style={styles.tripText}>
          Tracking Trip #{currentTripId}
        </Typography>
      )}
      
      {/* Permission Modals */}
      <LocationPermissionModal
        visible={showForegroundPermissionModal}
        onRequestPermission={handleRequestForegroundPermission}
        onCancel={() => setShowForegroundPermissionModal(false)}
        permissionType="foreground"
      />
      
      <LocationPermissionModal
        visible={showBackgroundPermissionModal}
        onRequestPermission={handleRequestBackgroundPermission}
        onCancel={() => setShowBackgroundPermissionModal(false)}
        permissionType="background"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginVertical: 8,
  },
  permissionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    padding: 8,
    backgroundColor: '#fff3cd',
    borderRadius: 4,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusText: {
    flex: 1,
  },
  warningText: {
    color: '#856404',
    flex: 1,
  },
  tripText: {
    marginTop: 8,
    textAlign: 'center',
  },
});

export default TrackingControls;