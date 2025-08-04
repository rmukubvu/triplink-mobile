import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileStackParamList } from '../types';
import ProfileScreen from '../../screens/profile/ProfileScreen';
import BiometricSettingsScreen from '../../screens/profile/BiometricSettingsScreen';
import SyncSettingsScreen from '../../screens/profile/SyncSettingsScreen';
import DataManagementScreen from '../../screens/profile/DataManagementScreen';
import PerformanceMonitorScreen from '../../screens/profile/PerformanceMonitorScreen';
import AppSettingsScreen from '../../screens/profile/AppSettingsScreen';
import { NotificationsScreen } from '../../screens/profile/NotificationsScreen';
import { NotificationPreferencesScreen } from '../../screens/profile/NotificationPreferencesScreen';
import { HeaderBar } from '../components/HeaderBar';
import { View, Text } from 'react-native';

// Placeholder screens
const AccountSettingsScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text>Account Settings Screen</Text>
  </View>
);

// Using our implemented NotificationsScreen instead of placeholder

const PrivacySettingsScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text>Privacy Settings Screen</Text>
  </View>
);

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export const ProfileStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <HeaderBar {...props} />,
      }}
    >
      <Stack.Screen 
        name="ProfileMain" 
        component={ProfileScreen}
        options={{
          title: 'My Profile',
        }}
      />
      <Stack.Screen 
        name="BiometricSettings" 
        component={BiometricSettingsScreen}
        options={{
          title: 'Biometric Authentication',
        }}
      />
      <Stack.Screen 
        name="AccountSettings" 
        component={AccountSettingsScreen}
        options={{
          title: 'Account Settings',
        }}
      />
      <Stack.Screen 
        name="NotificationSettings" 
        component={NotificationPreferencesScreen}
        options={{
          title: 'Notification Settings',
        }}
      />
      <Stack.Screen 
        name="Notifications" 
        component={NotificationsScreen}
        options={{
          title: 'Notifications',
        }}
      />
      <Stack.Screen 
        name="PrivacySettings" 
        component={PrivacySettingsScreen}
        options={{
          title: 'Privacy Settings',
        }}
      />
      <Stack.Screen 
        name="SyncSettings" 
        component={SyncSettingsScreen}
        options={{
          title: 'Sync Settings',
        }}
      />
      <Stack.Screen 
        name="DataManagement" 
        component={DataManagementScreen}
        options={{
          title: 'Data Management',
        }}
      />
      <Stack.Screen 
        name="PerformanceMonitor" 
        component={PerformanceMonitorScreen}
        options={{
          title: 'Performance Monitor',
        }}
      />
      <Stack.Screen 
        name="AppSettings" 
        component={AppSettingsScreen}
        options={{
          title: 'App Settings',
        }}
      />
    </Stack.Navigator>
  );
};