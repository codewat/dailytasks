import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import React, { useEffect } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AlarmRingingModal } from '@/components/AlarmRingingModal';
import { RestTimerOverlay } from '@/components/RestTimerOverlay';
import { COLORS } from '@/constants/theme';
import { TaskProvider } from '@/context/TaskContext';

async function checkAndApplyOtaUpdate(): Promise<void> {
  if (__DEV__ || Platform.OS === 'web' || !Updates.isEnabled) return;
  try {
    const result = await Updates.checkForUpdateAsync();
    if (result.isAvailable) {
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    }
  } catch {
    // Ignore transient offline / update check errors
  }
}

export default function RootLayout() {
  useEffect(() => {
    void checkAndApplyOtaUpdate();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkAndApplyOtaUpdate();
      }
    });
    return () => {
      sub.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <TaskProvider>
        <View style={styles.root}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="task/[id]"
              options={{
                headerShown: false,
                presentation: 'card',
              }}
            />
            <Stack.Screen
              name="task-editor"
              options={{
                headerShown: false,
                presentation: 'modal',
              }}
            />
          </Stack>
          <RestTimerOverlay />
          <AlarmRingingModal />
        </View>
      </TaskProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
