import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AlarmRingingModal } from '@/components/AlarmRingingModal';
import { RestTimerOverlay } from '@/components/RestTimerOverlay';
import { COLORS } from '@/constants/theme';
import { TaskProvider } from '@/context/TaskContext';

export default function RootLayout() {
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
