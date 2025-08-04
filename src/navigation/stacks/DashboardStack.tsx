import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DashboardStackParamList } from '../types';
import DashboardScreen from '../../screens/dashboard/DashboardScreen';
import { HeaderBar } from '../components/HeaderBar';

const Stack = createNativeStackNavigator<DashboardStackParamList>();

export const DashboardStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <HeaderBar {...props} />,
      }}
    >
      <Stack.Screen 
        name="DashboardMain" 
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
        }}
      />
    </Stack.Navigator>
  );
};