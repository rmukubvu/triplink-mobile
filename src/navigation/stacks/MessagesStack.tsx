import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MessagesStackParamList } from '../types';
import { HeaderBar } from '../components/HeaderBar';
import { View, Text } from 'react-native';
import ConversationListScreen from '../../screens/messages/ConversationListScreen';
import ConversationScreen from '../../screens/messages/ConversationScreen';

// Placeholder for NewMessageScreen
const NewMessageScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text>New Message Screen</Text>
  </View>
);

const Stack = createNativeStackNavigator<MessagesStackParamList>();

export const MessagesStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <HeaderBar {...props} />,
      }}
    >
      <Stack.Screen 
        name="MessagesMain" 
        component={ConversationListScreen}
        options={{
          title: 'Messages',
        }}
      />
      <Stack.Screen 
        name="Conversation" 
        component={ConversationScreen}
        options={({ route }) => ({
          title: route.params?.title || 'Conversation',
        })}
      />
      <Stack.Screen 
        name="NewMessage" 
        component={NewMessageScreen}
        options={{
          title: 'New Message',
        }}
      />
    </Stack.Navigator>
  );
};