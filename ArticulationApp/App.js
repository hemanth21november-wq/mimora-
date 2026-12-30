import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { VoxyPresence } from './src/components/VoxyMascot';
import { deleteRecording } from './src/hooks/useRecorder';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  useEffect(() => {
    // A forced close can leave a recording behind.
    deleteRecording();
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <VoxyPresence>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </VoxyPresence>
    </SafeAreaProvider>
  );
}
