import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TripsStackParamList } from '../types';
import { HeaderBar } from '../components/HeaderBar';
import { TripsScreen } from '../../screens/trips/TripsScreen';
import { TripDetailScreen } from '../../screens/trips/TripDetailScreen';

const Stack = createNativeStackNavigator<TripsStackParamList>();

export const TripsStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <HeaderBar {...props} />,
      }}
    >
      <Stack.Screen 
        name="TripsMain" 
        component={TripsScreen}
        options={{
          title: 'My Trips',
        }}
      />
      <Stack.Screen 
        name="TripDetail" 
        component={TripDetailScreen}
        options={{
          title: 'Trip Details',
        }}
      />
    </Stack.Navigator>
  );
};