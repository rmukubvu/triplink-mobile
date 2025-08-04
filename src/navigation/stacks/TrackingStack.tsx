import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TrackingStackParamList } from '../types';
import { HeaderBar } from '../components/HeaderBar';
import { ShipmentListScreen } from '../../screens/tracking/ShipmentListScreen';
import { View, Text } from 'react-native';

// Placeholder for TrackingScreen
const TrackingScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text>Tracking Screen</Text>
  </View>
);

// Placeholder for TrackingDetailScreen
const TrackingDetailScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text>Tracking Detail Screen</Text>
  </View>
);

// Import the actual ShipmentDetailScreen
import { ShipmentDetailScreen } from '../../screens/tracking/ShipmentDetailScreen';

const Stack = createNativeStackNavigator<TrackingStackParamList>();

export const TrackingStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <HeaderBar {...props} />,
      }}
    >
      <Stack.Screen 
        name="TrackingMain" 
        component={ShipmentListScreen}
        options={{
          title: 'My Shipments',
        }}
      />
      <Stack.Screen 
        name="TrackingDetail" 
        component={TrackingDetailScreen}
        options={{
          title: 'Tracking Details',
        }}
      />
      <Stack.Screen 
        name="ShipmentList" 
        component={ShipmentListScreen}
        options={{
          title: 'My Shipments',
        }}
      />
      <Stack.Screen 
        name="ShipmentDetail" 
        component={ShipmentDetailScreen}
        options={{
          title: 'Shipment Details',
        }}
      />
    </Stack.Navigator>
  );
};