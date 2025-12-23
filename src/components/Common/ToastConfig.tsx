import React from 'react';
import { View, Text } from 'react-native';

export const ToastConfig = {
  success: (internalState: any) => (
    <View style={{
      backgroundColor: '#34C759',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 8,
      maxWidth: '90%',
    }}>
      <Text style={{
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
      }}>
        {internalState.text1}
      </Text>
      {internalState.text2 && (
        <Text style={{
          color: 'white',
          fontSize: 14,
          marginTop: 4,
        }}>
          {internalState.text2}
        </Text>
      )}
    </View>
  ),
  error: (internalState: any) => (
    <View style={{
      backgroundColor: '#FF3B30',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 8,
      maxWidth: '90%',
    }}>
      <Text style={{
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
      }}>
        {internalState.text1}
      </Text>
      {internalState.text2 && (
        <Text style={{
          color: 'white',
          fontSize: 14,
          marginTop: 4,
        }}>
          {internalState.text2}
        </Text>
      )}
    </View>
  ),
  info: (internalState: any) => (
    <View style={{
      backgroundColor: '#007AFF',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 8,
      maxWidth: '90%',
    }}>
      <Text style={{
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
      }}>
        {internalState.text1}
      </Text>
      {internalState.text2 && (
        <Text style={{
          color: 'white',
          fontSize: 14,
          marginTop: 4,
        }}>
          {internalState.text2}
        </Text>
      )}
    </View>
  ),
};

export default ToastConfig;