import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getAlarmToneOption,
  getVibrationOption,
} from '@/constants/alarmOptions';
import { CATEGORY_META, COLORS, SHADOW } from '@/constants/theme';
import { useTasks } from '@/context/TaskContext';
import type { DailyTask } from '@/types/task';
import {
  formatTime12h,
  getScheduleSummary,
  sortTasksForDay,
} from '@/utils/date';

export default function AlarmsScreen() {
  const {
    tasks,
    toggleTaskAlarm,
    triggerAlarmPreview,
    notificationPermission,
    requestPermissions,
    restTimer,
  } = useTasks();

  const { activeAlarms, otherTimed } = useMemo(() => {
    const sorted = sortTasksForDay(tasks);
    return {
      activeAlarms: sorted.filter((t) => t.alarmEnabled && Boolean(t.time)),
      otherTimed: sorted.filter((t) => !t.alarmEnabled || !t.time),
    };
  }, [tasks]);

  const renderAlarmRow = (task: DailyTask) => {
    const meta = CATEGORY_META[task.category];
    return (
      <Pressable
        key={task.id}
        onPress={() =>
          router.push({ pathname: '/task-editor', params: { id: task.id } })
        }
        style={[
          styles.alarmCard,
          task.alarmEnabled && styles.alarmCardEnabled,
        ]}
      >
        <View style={styles.alarmLeft}>
          <View style={styles.timeRow}>
            <Text
              style={[
                styles.alarmTime,
                !task.alarmEnabled && styles.alarmTimeMuted,
              ]}
            >
              {task.time ? formatTime12h(task.time) : 'No time'}
            </Text>
            <View style={[styles.catPill, { backgroundColor: meta.bg }]}>
              <Text style={[styles.catPillText, { color: meta.color }]}>
                {meta.label}
              </Text>
            </View>
          </View>
          <Text style={styles.alarmTitle} numberOfLines={1}>
            {task.title}
          </Text>
          <Text style={styles.alarmSchedule}>
            {getScheduleSummary(task)}
            {task.alarmEnabled
              ? ` • ${getAlarmToneOption(task.alarmTone).label} • ${getVibrationOption(task.alarmVibration).label} vibe`
              : ''}
          </Text>
        </View>

        <View style={styles.alarmControls}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              triggerAlarmPreview(task);
            }}
            hitSlop={8}
            style={styles.previewBtn}
          >
            <Ionicons
              name="notifications-outline"
              size={18}
              color={COLORS.primary}
            />
          </Pressable>
          <Switch
            value={task.alarmEnabled}
            onValueChange={() => void toggleTaskAlarm(task.id)}
            trackColor={{ false: COLORS.borderStrong, true: COLORS.primaryBorder }}
            thumbColor={task.alarmEnabled ? COLORS.primary : '#F4F4F5'}
          />
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          restTimer.isActive && { paddingBottom: 200 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Alarms & Reminders</Text>
            <Text style={styles.subtitle}>
              {activeAlarms.length} active alarm
              {activeAlarms.length === 1 ? '' : 's'} scheduled
            </Text>
          </View>

          <Pressable
            onPress={() =>
              router.push({
                pathname: '/task-editor',
                params: { defaultAlarm: 'true' },
              })
            }
            style={styles.addBtn}
          >
            <Ionicons name="add" size={20} color={COLORS.white} />
            <Text style={styles.addBtnText}>New Alarm</Text>
          </Pressable>
        </View>

        {/* Permission Status Banner */}
        {Platform.OS !== 'web' && notificationPermission !== 'granted' ? (
          <View style={styles.permBanner}>
            <Ionicons name="notifications-off" size={22} color={COLORS.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.permTitle}>Enable Phone Alarm Notifications</Text>
              <Text style={styles.permBody}>
                Allow notifications so your 6:30 AM and task reminders ring even
                when the app is closed.
              </Text>
            </View>
            <Pressable
              onPress={() => void requestPermissions()}
              style={styles.permBtn}
            >
              <Text style={styles.permBtnText}>Allow</Text>
            </Pressable>
          </View>
        ) : null}

        {Platform.OS === 'web' ? (
          <View style={styles.infoBanner}>
            <Ionicons
              name="phone-portrait-outline"
              size={18}
              color={COLORS.inkSecondary}
            />
            <Text style={styles.infoText}>
              Tip: Run on your phone via Expo Go / Development Build for native
              lock-screen alarms. Tap the bell icon on any task to test the alarm
              screen right now!
            </Text>
          </View>
        ) : null}

        {/* Active Alarms */}
        <Text style={styles.sectionLabel}>
          ACTIVE ALARMS ({activeAlarms.length})
        </Text>
        {activeAlarms.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No active alarms yet. Toggle any task below or tap “New Alarm”.
            </Text>
          </View>
        ) : (
          activeAlarms.map(renderAlarmRow)
        )}

        {/* Other Tasks */}
        {otherTimed.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 18 }]}>
              ALARM OFF ({otherTimed.length})
            </Text>
            {otherTimed.map(renderAlarmRow)}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.inkMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  permBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.warningSoft,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  permTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  permBody: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  permBtn: {
    backgroundColor: COLORS.warning,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  permBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.inkSecondary,
    lineHeight: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
    marginBottom: 10,
    marginLeft: 2,
  },
  alarmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  alarmCardEnabled: {
    borderColor: COLORS.primaryBorder,
  },
  alarmLeft: {
    flex: 1,
    gap: 4,
    paddingRight: 10,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alarmTime: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  alarmTimeMuted: {
    color: COLORS.inkMuted,
  },
  catPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  catPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  alarmTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  alarmSchedule: {
    fontSize: 12,
    color: COLORS.inkMuted,
    fontWeight: '500',
  },
  alarmControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  previewBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
});
