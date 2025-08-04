import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { Screen } from '../../components/layout/Screen';
import { Input } from '../../components/forms/Input';
import { Button } from '../../components/ui/Button';
import { isValidEmail, isValidPassword } from '../../utils/validation/validationUtils';
import { useAppDispatch, useAppSelector } from '../../state/hooks/useAppDispatch';
import { loginUser, clearError } from '../../state/slices/authSlice';
import { 
  isBiometricAvailable, 
  isBiometricEnabled, 
  authenticateWithBiometrics 
} from '../../services/auth/biometricAuth';
import { Ionicons } from '@expo/vector-icons';

type LoginScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export const LoginScreen = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const dispatch = useAppDispatch();
  
  // Get auth state from Redux
  const { isLoading, error: authError, isAuthenticated } = useAppSelector(state => state.auth);
  
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Error state
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');
  
  // Biometric state
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  // Check biometric availability on mount
  useEffect(() => {
    const checkBiometric = async () => {
      const available = await isBiometricAvailable();
      const enabled = await isBiometricEnabled();
      
      setBiometricAvailable(available);
      setBiometricEnabled(enabled);
      
      // If biometric is available and enabled, try to authenticate automatically
      if (available && enabled) {
        handleBiometricLogin();
      }
    };
    
    checkBiometric();
  }, []);

  // Clear errors when inputs change
  useEffect(() => {
    if (email) setEmailError('');
    if (password) setPasswordError('');
    if (authError) dispatch(clearError());
  }, [email, password, dispatch]);

  // Update general error when auth error changes
  useEffect(() => {
    if (authError) {
      setGeneralError(authError);
    }
  }, [authError]);

  // Validate form
  const validateForm = (): boolean => {
    let isValid = true;
    
    // Reset errors
    setEmailError('');
    setPasswordError('');
    setGeneralError('');
    
    // Validate email
    if (!email.trim()) {
      setEmailError('Email is required');
      isValid = false;
    } else if (!isValidEmail(email)) {
      setEmailError('Please enter a valid email address');
      isValid = false;
    }
    
    // Validate password
    if (!password) {
      setPasswordError('Password is required');
      isValid = false;
    } else if (!isValidPassword(password)) {
      setPasswordError('Password must be at least 8 characters with at least one letter and one number');
      isValid = false;
    }
    
    return isValid;
  };

  // Handle login with credentials
  const handleLogin = async () => {
    if (!validateForm()) return;
    
    // Clear any previous errors
    setGeneralError('');
    
    // Dispatch login action
    dispatch(loginUser({ email, password }));
  };
  
  // Handle biometric login
  const handleBiometricLogin = async () => {
    try {
      // Clear any previous errors
      setGeneralError('');
      
      // Authenticate with biometrics
      const credentials = await authenticateWithBiometrics();
      
      if (credentials) {
        // Dispatch login action with retrieved credentials
        dispatch(loginUser({ 
          email: credentials.email, 
          password: credentials.password 
        }));
      }
    } catch (error) {
      console.error('Biometric login error:', error);
      setGeneralError(
        error instanceof Error 
          ? error.message 
          : 'Biometric authentication failed. Please try again or use email/password.'
      );
    }
  };

  return (
    <Screen scrollable>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.logoContainer}>
          <Image 
            source={require('../../../assets/icon.png')} 
            style={styles.logo} 
            resizeMode="contain"
          />
          <Text style={styles.title}>TripLink</Text>
          <Text style={styles.subtitle}>Login to your account</Text>
        </View>
        
        {generalError ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{generalError}</Text>
          </View>
        ) : null}
        
        <View style={styles.formContainer}>
          <Input
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            error={emailError}
            autoCorrect={false}
          />
          
          <Input
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={passwordError}
          />
          
          <TouchableOpacity 
            style={styles.forgotPasswordContainer}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>
          
          <Button
            title="Login"
            onPress={handleLogin}
            isLoading={isLoading}
            style={styles.loginButton}
            size="large"
          />
          
          {biometricAvailable && (
            <TouchableOpacity 
              style={styles.biometricButton}
              onPress={handleBiometricLogin}
              disabled={isLoading}
            >
              <Ionicons 
                name={Platform.OS === 'ios' ? 'ios-finger-print' : 'md-finger-print'} 
                size={24} 
                color="#0066CC" 
              />
              <Text style={styles.biometricText}>
                {biometricEnabled ? 'Login with Biometrics' : 'Enable Biometric Login'}
              </Text>
            </TouchableOpacity>
          )}
          
          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.registerLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#0066CC',
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
  },
  formContainer: {
    width: '100%',
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    color: '#0066CC',
    fontSize: 14,
  },
  loginButton: {
    marginBottom: 24,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  registerText: {
    color: '#666666',
  },
  registerLink: {
    color: '#0066CC',
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#D32F2F',
    textAlign: 'center',
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    padding: 12,
    borderWidth: 1,
    borderColor: '#0066CC',
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  biometricText: {
    color: '#0066CC',
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
  },
});

export default LoginScreen;