import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ScrollView } from 'react-native';
import { Screen } from '../../components/layout/Screen';
import { Typography, Card, Divider } from '../../components/ui/index';
import { colors, spacing } from '../../theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Switch, RadioButton, List } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Theme types
type ThemeOption = 'light' | 'dark' | 'system';
type LanguageOption = 'en' | 'es' | 'fr';

// Settings keys
const THEME_SETTING_KEY = '@triplink:theme';
const LANGUAGE_SETTING_KEY = '@triplink:language';
const DATA_SAVING_MODE_KEY = '@triplink:dataSavingMode';
const NOTIFICATION_SETTINGS_KEY = '@triplink:notificationSettings';

// Default notification settings
const defaultNotificationSettings = {
  tripDeparture: true,
  tripArrival: true,
  delays: true,
  etaUpdates: true,
  loadStatus: true,
  locationUpdates: false,
  emailEnabled: true,
  pushEnabled: true,
};

export const AppSettingsScreen = () => {
  // State for settings
  const [theme, setTheme] = useState<ThemeOption>('system');
  const [language, setLanguage] = useState<LanguageOption>('en');
  const [dataSavingMode, setDataSavingMode] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState(defaultNotificationSettings);
  const [isLoading, setIsLoading] = useState(true);

  // Load settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        setIsLoading(true);
        
        // Load theme setting
        const savedTheme = await AsyncStorage.getItem(THEME_SETTING_KEY);
        if (savedTheme) {
          setTheme(savedTheme as ThemeOption);
        }
        
        // Load language setting
        const savedLanguage = await AsyncStorage.getItem(LANGUAGE_SETTING_KEY);
        if (savedLanguage) {
          setLanguage(savedLanguage as LanguageOption);
        }
        
        // Load data saving mode
        const savedDataSavingMode = await AsyncStorage.getItem(DATA_SAVING_MODE_KEY);
        if (savedDataSavingMode) {
          setDataSavingMode(savedDataSavingMode === 'true');
        }
        
        // Load notification settings
        const savedNotificationSettings = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
        if (savedNotificationSettings) {
          setNotificationSettings(JSON.parse(savedNotificationSettings));
        }
      } catch (error) {
        console.error('Error loading settings:', error);
        Alert.alert('Error', 'Failed to load settings.');
      } finally {
        setIsLoading(false);
      }
    };
    
    loadSettings();
  }, []);

  // Save theme setting
  const saveTheme = async (newTheme: ThemeOption) => {
    try {
      setTheme(newTheme);
      await AsyncStorage.setItem(THEME_SETTING_KEY, newTheme);
      // In a real app, we would apply the theme change here
    } catch (error) {
      console.error('Error saving theme setting:', error);
      Alert.alert('Error', 'Failed to save theme setting.');
    }
  };

  // Save language setting
  const saveLanguage = async (newLanguage: LanguageOption) => {
    try {
      setLanguage(newLanguage);
      await AsyncStorage.setItem(LANGUAGE_SETTING_KEY, newLanguage);
      // In a real app, we would apply the language change here
    } catch (error) {
      console.error('Error saving language setting:', error);
      Alert.alert('Error', 'Failed to save language setting.');
    }
  };

  // Toggle data saving mode
  const toggleDataSavingMode = async (value: boolean) => {
    try {
      setDataSavingMode(value);
      await AsyncStorage.setItem(DATA_SAVING_MODE_KEY, value.toString());
      // In a real app, we would apply the data saving mode change here
    } catch (error) {
      console.error('Error toggling data saving mode:', error);
      Alert.alert('Error', 'Failed to update data saving mode.');
    }
  };

  // Toggle notification setting
  const toggleNotificationSetting = async (key: keyof typeof defaultNotificationSettings) => {
    try {
      const updatedSettings = {
        ...notificationSettings,
        [key]: !notificationSettings[key]
      };
      
      setNotificationSettings(updatedSettings);
      await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(updatedSettings));
      // In a real app, we would update the notification settings on the server
    } catch (error) {
      console.error('Error updating notification setting:', error);
      Alert.alert('Error', 'Failed to update notification setting.');
    }
  };

  // Get language display name
  const getLanguageDisplayName = (code: LanguageOption) => {
    switch (code) {
      case 'en': return 'English';
      case 'es': return 'Español';
      case 'fr': return 'Français';
      default: return 'English';
    }
  };

  return (
    <Screen scrollable>
      <Typography variant="h4" style={styles.screenTitle}>
        App Settings
      </Typography>
      
      {/* Theme Settings */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Theme
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Choose how the app appears on your device.
        </Typography>
        
        <RadioButton.Group onValueChange={value => saveTheme(value as ThemeOption)} value={theme}>
          <View style={styles.radioItem}>
            <RadioButton.Android value="light" color={colors.primary.main} />
            <View style={styles.radioLabel}>
              <Typography variant="body1">Light</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Always use light theme
              </Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <RadioButton.Android value="dark" color={colors.primary.main} />
            <View style={styles.radioLabel}>
              <Typography variant="body1">Dark</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Always use dark theme
              </Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <RadioButton.Android value="system" color={colors.primary.main} />
            <View style={styles.radioLabel}>
              <Typography variant="body1">System Default</Typography>
              <Typography variant="caption" color={colors.text.secondary}>
                Follow system theme settings
              </Typography>
            </View>
          </View>
        </RadioButton.Group>
      </Card>
      
      {/* Language Settings */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Language
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Select your preferred language for the app.
        </Typography>
        
        <RadioButton.Group onValueChange={value => saveLanguage(value as LanguageOption)} value={language}>
          <View style={styles.radioItem}>
            <RadioButton.Android value="en" color={colors.primary.main} />
            <View style={styles.radioLabel}>
              <Typography variant="body1">English</Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <RadioButton.Android value="es" color={colors.primary.main} />
            <View style={styles.radioLabel}>
              <Typography variant="body1">Español</Typography>
            </View>
          </View>
          
          <View style={styles.radioItem}>
            <RadioButton.Android value="fr" color={colors.primary.main} />
            <View style={styles.radioLabel}>
              <Typography variant="body1">Français</Typography>
            </View>
          </View>
        </RadioButton.Group>
      </Card>
      
      {/* Data Usage Settings */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Data Usage
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Manage how the app uses your mobile data.
        </Typography>
        
        <View style={styles.settingItem}>
          <View>
            <Typography variant="body1">Data Saving Mode</Typography>
            <Typography variant="caption" color={colors.text.secondary}>
              Reduce data usage by loading lower quality images and optimizing network requests
            </Typography>
          </View>
          <Switch
            value={dataSavingMode}
            onValueChange={toggleDataSavingMode}
            color={colors.primary.main}
          />
        </View>
      </Card>
      
      {/* Notification Settings */}
      <Card variant="outlined" style={styles.card}>
        <Typography variant="h5" style={styles.sectionTitle}>
          Notification Preferences
        </Typography>
        
        <Typography variant="body2" color={colors.text.secondary} style={styles.description}>
          Choose which notifications you want to receive.
        </Typography>
        
        <List.Section>
          <List.Subheader>Trip Notifications</List.Subheader>
          
          <View style={styles.settingItem}>
            <Typography variant="body1">Trip Departure</Typography>
            <Switch
              value={notificationSettings.tripDeparture}
              onValueChange={() => toggleNotificationSetting('tripDeparture')}
              color={colors.primary.main}
            />
          </View>
          
          <Divider />
          
          <View style={styles.settingItem}>
            <Typography variant="body1">Trip Arrival</Typography>
            <Switch
              value={notificationSettings.tripArrival}
              onValueChange={() => toggleNotificationSetting('tripArrival')}
              color={colors.primary.main}
            />
          </View>
          
          <Divider />
          
          <View style={styles.settingItem}>
            <Typography variant="body1">Delays</Typography>
            <Switch
              value={notificationSettings.delays}
              onValueChange={() => toggleNotificationSetting('delays')}
              color={colors.primary.main}
            />
          </View>
          
          <Divider />
          
          <View style={styles.settingItem}>
            <Typography variant="body1">ETA Updates</Typography>
            <Switch
              value={notificationSettings.etaUpdates}
              onValueChange={() => toggleNotificationSetting('etaUpdates')}
              color={colors.primary.main}
            />
          </View>
          
          <List.Subheader>Load Notifications</List.Subheader>
          
          <View style={styles.settingItem}>
            <Typography variant="body1">Load Status Changes</Typography>
            <Switch
              value={notificationSettings.loadStatus}
              onValueChange={() => toggleNotificationSetting('loadStatus')}
              color={colors.primary.main}
            />
          </View>
          
          <Divider />
          
          <View style={styles.settingItem}>
            <Typography variant="body1">Location Updates</Typography>
            <Switch
              value={notificationSettings.locationUpdates}
              onValueChange={() => toggleNotificationSetting('locationUpdates')}
              color={colors.primary.main}
            />
          </View>
          
          <List.Subheader>Delivery Methods</List.Subheader>
          
          <View style={styles.settingItem}>
            <Typography variant="body1">Push Notifications</Typography>
            <Switch
              value={notificationSettings.pushEnabled}
              onValueChange={() => toggleNotificationSetting('pushEnabled')}
              color={colors.primary.main}
            />
          </View>
          
          <Divider />
          
          <View style={styles.settingItem}>
            <Typography variant="body1">Email Notifications</Typography>
            <Switch
              value={notificationSettings.emailEnabled}
              onValueChange={() => toggleNotificationSetting('emailEnabled')}
              color={colors.primary.main}
            />
          </View>
        </List.Section>
      </Card>
      
      <View style={styles.footer}>
        <Typography variant="caption" color={colors.text.secondary} align="center">
          Changes are saved automatically
        </Typography>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenTitle: {
    marginBottom: spacing.md,
  },
  card: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  description: {
    marginBottom: spacing.md,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  radioLabel: {
    marginLeft: spacing.xs,
    flex: 1,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  footer: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
});

export default AppSettingsScreen;