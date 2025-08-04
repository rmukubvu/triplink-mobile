import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, Alert, ActivityIndicator } from 'react-native';
import { Screen } from '../../components/layout/Screen';
import { Button } from '../../components/ui/Button';
import { useAppSelector } from '../../state/hooks/useAppSelector';
import { 
  isBiometricAvailable, 
  isBiometricEnabled, 
  enableBiometricAuth, 
  disableBiometricAuth,
  getBiometricTypes
} from '../../services/auth/biometricAuth';

export const BiometricSettingsScreen = () => {
  // Get user from Redux state
  const { user } = useAppSelector(state => state.auth);
  
  // State
  const [isAvailable, setIsAvailable] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [biometricTypes, setBiometricTypes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Check biometric availability and status on mount
  useEffect(() => {
    const checkBiometricStatus = async () => {
      try {
        setIsLoading(true);
        const [available, enabled, types] = await Promise.all([
          isBiometricAvailable(),
          isBiometricEnabled(),
          getBiometricTypes()
        ]);
        
        setIsAvailable(available);
        setIsEnabled(enabled);
        setBiometricTypes(types);
      } catch (error) {
        console.error('Error checking biometric status:', error);
        Alert.alert('Error', 'Failed to check biometric authentication status.');
      } finally {
        setIsLoading(false);
      }
    };
    
    checkBiometricStatus();
  }, []);

  // Toggle biometric authentication
  const toggleBiometricAuth = async (value: boolean) => {
    try {
      setIsLoading(true);
      
      if (value) {
        // Enable biometric authentication
        if (!user?.email) {
          Alert.alert('Error', 'User email not found. Please log in again.');
          return;
        }
        
        // Prompt for confirmation
        Alert.alert(
          'Enable Biometric Login',
          'This will store your credentials securely for biometric login. Continue?',
          [
            {
              text: 'Cancel',
              style: 'cancel'
            },
            {
              text: 'Enable',
              onPress: async () => {
                // In a real app, we would prompt for the password again here
                // For this implementation, we'll simulate with a placeholder
                const password = 'Password123'; // This would come from user input in a real app
                
                const success = await enableBiometricAuth(user.email, password);
                
                if (success) {
                  setIsEnabled(true);
                  Alert.alert('Success', 'Biometric login has been enabled.');
                } else {
                  Alert.alert('Error', 'Failed to enable biometric login.');
                }
                
                setIsLoading(false);
              }
            }
          ]
        );
      } else {
        // Disable biometric authentication
        const success = await disableBiometricAuth();
        
        if (success) {
          setIsEnabled(false);
          Alert.alert('Success', 'Biometric login has been disabled.');
        } else {
          Alert.alert('Error', 'Failed to disable biometric login.');
        }
        
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error toggling biometric auth:', error);
      Alert.alert('Error', 'An error occurred while updating biometric settings.');
      setIsLoading(false);
    }
  };

  // Render loading state
  if (isLoading) {
    return (
      <Screen>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0066CC" />
          <Text style={styles.loadingText}>Loading biometric settings...</Text>
        </View>
      </Screen>
    );
  }

  // Render not available state
  if (!isAvailable) {
    return (
      <Screen>
        <View style={styles.container}>
          <Text style={styles.title}>Biometric Authentication</Text>
          <Text style={styles.notAvailableText}>
            Biometric authentication is not available on this device.
          </Text>
          <Text style={styles.notAvailableSubtext}>
            Your device either doesn't support biometric authentication or doesn't have any biometric data enrolled.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.container}>
        <Text style={styles.title}>Biometric Authentication</Text>
        
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            Biometric authentication allows you to log in using your device's biometric features instead of entering your password.
          </Text>
          
          {biometricTypes.length > 0 && (
            <Text style={styles.availableText}>
              Available biometric methods: {biometricTypes.join(', ')}
            </Text>
          )}
        </View>
        
        <View style={styles.settingContainer}>
          <Text style={styles.settingText}>Enable Biometric Login</Text>
          <Switch
            value={isEnabled}
            onValueChange={toggleBiometricAuth}
            trackColor={{ false: '#767577', true: '#81b0ff' }}
            thumbColor={isEnabled ? '#0066CC' : '#f4f3f4'}
          />
        </View>
        
        {isEnabled && (
          <View style={styles.warningContainer}>
            <Text style={styles.warningText}>
              Your login credentials are securely stored on this device. You can disable biometric login at any time.
            </Text>
            <Button
              title="Disable Biometric Login"
              onPress={() => toggleBiometricAuth(false)}
              variant="outline"
              style={styles.disableButton}
            />
          </View>
        )}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666666',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#333333',
  },
  infoContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
  },
  infoText: {
    fontSize: 16,
    color: '#333333',
    marginBottom: 12,
  },
  availableText: {
    fontSize: 14,
    color: '#666666',
    fontStyle: 'italic',
  },
  settingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  settingText: {
    fontSize: 18,
    color: '#333333',
  },
  warningContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#333333',
    marginBottom: 16,
  },
  disableButton: {
    marginTop: 8,
  },
  notAvailableText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#D32F2F',
    marginBottom: 16,
  },
  notAvailableSubtext: {
    fontSize: 16,
    color: '#666666',
  },
});

export default BiometricSettingsScreen;