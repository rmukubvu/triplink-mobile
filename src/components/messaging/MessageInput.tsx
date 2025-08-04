import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius } from '../../theme/theme';

interface MessageInputProps {
  onSendMessage: (text: string) => void;
  onSendImage: () => void;
  disabled?: boolean;
}

export const MessageInput: React.FC<MessageInputProps> = ({
  onSendMessage,
  onSendImage,
  disabled = false,
}) => {
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (message.trim().length === 0 || disabled) return;
    
    onSendMessage(message.trim());
    setMessage('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.attachButton}
          onPress={onSendImage}
          disabled={disabled}
        >
          <Ionicons
            name="image-outline"
            size={24}
            color={disabled ? colors.text.disabled : colors.primary.main}
          />
        </TouchableOpacity>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={500}
            editable={!disabled}
          />
        </View>
        <TouchableOpacity
          style={[
            styles.sendButton,
            message.trim().length === 0 || disabled
              ? styles.sendButtonDisabled
              : null,
          ]}
          onPress={handleSend}
          disabled={message.trim().length === 0 || disabled}
        >
          <Ionicons name="send" size={20} color={colors.neutral.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.neutral.white,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.border,
  },
  inputContainer: {
    flex: 1,
    marginHorizontal: spacing.sm,
    backgroundColor: colors.neutral.light,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.sm,
    maxHeight: 100,
  },
  input: {
    minHeight: 40,
    maxHeight: 100,
    fontSize: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : 8,
    paddingBottom: Platform.OS === 'ios' ? 10 : 8,
  },
  attachButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: borderRadius.round,
  },
  sendButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary.main,
    borderRadius: borderRadius.round,
  },
  sendButtonDisabled: {
    backgroundColor: colors.neutral.border,
  },
});

export default MessageInput;