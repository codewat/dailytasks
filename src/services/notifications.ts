import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';
import { Platform } from 'react-native';
import {
  DEFAULT_ALARM_TONE,
  DEFAULT_VIBRATION_MODE,
  getAlarmToneOption,
  getVibrationOption,
} from '@/constants/alarmOptions';
import type { AlarmTone, DailyTask, VibrationMode } from '@/types/task';
import { formatTime12h, parseDateKey, parseTime24 } from '@/utils/date';

const TIMER_CHANNEL_ID = 'daily-tasks-rest-timer';

let handlerConfigured = false;

export function configureNotifications(): void {
  if (Platform.OS === 'web' || handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Android 8+ locks sound & vibration per channel ID.
 * Creating a dedicated channel per (tone, vibration) combo ensures the user's
 * exact tone and vibration choice actually plays on the lock screen.
 */
export async function ensureAlarmChannel(
  tone: AlarmTone = DEFAULT_ALARM_TONE,
  vibration: VibrationMode = DEFAULT_VIBRATION_MODE
): Promise<string> {
  const channelId = `alarm_v2_${tone}_${vibration}`;
  if (Platform.OS !== 'android') return channelId;

  const toneOpt = getAlarmToneOption(tone);
  const vibeOpt = getVibrationOption(vibration);

  await Notifications.setNotificationChannelAsync(channelId, {
    name: `Alarm • ${toneOpt.label} (${vibeOpt.label} vibe)`,
    importance: AndroidImportance.MAX,
    sound: toneOpt.notificationSound,
    enableVibrate: vibeOpt.enabled,
    vibrationPattern: vibeOpt.enabled ? vibeOpt.pattern : undefined,
    lightColor: '#E85D2A',
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
  });

  return channelId;
}

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await ensureAlarmChannel(DEFAULT_ALARM_TONE, DEFAULT_VIBRATION_MODE);

  await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_ID, {
    name: 'Workout Rest Timer',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
    lightColor: '#4F46E5',
    sound: 'alarm_pulse.wav',
    enableVibrate: true,
  });
}

export async function getNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'undetermined' | 'web'
> {
  if (Platform.OS === 'web') return 'web';
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (perms.granted) return 'granted';
    if (perms.canAskAgain) return 'undetermined';
    return 'denied';
  } catch {
    return 'undetermined';
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await ensureNotificationChannels();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: false,
        allowSound: true,
      },
    });
    return requested.granted;
  } catch (error) {
    console.warn('Notification permission request failed:', error);
    return false;
  }
}

export async function cancelTaskAlarms(notificationIds?: string[]): Promise<void> {
  if (Platform.OS === 'web' || !notificationIds || notificationIds.length === 0) {
    return;
  }
  await Promise.all(
    notificationIds.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => {})
    )
  );
}

/**
 * Generates up to `maxCount` upcoming Date occurrences at exact hour:minute:second
 * for everyday or specific-weekday tasks when second > 0.
 */
function getUpcomingExactDates(
  hour: number,
  minute: number,
  second: number,
  allowedWeekdays: number[] | null,
  maxCount = 7
): Date[] {
  const results: Date[] = [];
  const nowMs = Date.now();
  const base = new Date();
  base.setHours(hour, minute, second, 0);

  for (let offsetDays = 0; offsetDays < 35 && results.length < maxCount; offsetDays++) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + offsetDays);
    if (candidate.getTime() <= nowMs + 1500) continue;
    if (allowedWeekdays && !allowedWeekdays.includes(candidate.getDay())) {
      continue;
    }
    results.push(candidate);
  }
  return results;
}

export async function scheduleTaskAlarms(task: DailyTask): Promise<string[]> {
  if (Platform.OS === 'web') return [];

  await cancelTaskAlarms(task.notificationIds);

  if (!task.alarmEnabled || !task.time) {
    return [];
  }

  const parsedTime = parseTime24(task.time);
  if (!parsedTime) return [];

  const granted = await requestNotificationPermissions();
  if (!granted) return [];

  const tone = task.alarmTone ?? DEFAULT_ALARM_TONE;
  const vibration = task.alarmVibration ?? DEFAULT_VIBRATION_MODE;
  const toneOpt = getAlarmToneOption(tone);
  const vibeOpt = getVibrationOption(vibration);
  const channelId = await ensureAlarmChannel(tone, vibration);

  const { hour, minute, second } = parsedTime;
  const formattedTime = formatTime12h(task.time);
  const bodyPreview =
    task.checklist.length > 0
      ? `${formattedTime} • ${task.checklist.length} items ready`
      : task.workoutExercises.length > 0
        ? `${formattedTime} • ${task.workoutExercises.length} workout exercises`
        : task.notes || `${formattedTime} • Tap to focus & complete`;

  const content: Notifications.NotificationContentInput = {
    title: `⏰ ${task.title}`,
    body: bodyPreview,
    sound: toneOpt.notificationSound ?? false,
    priority: 'max',
    vibrate: vibeOpt.enabled ? vibeOpt.pattern : undefined,
    color: '#E85D2A',
    interruptionLevel: 'timeSensitive',
    data: {
      type: 'task-alarm',
      taskId: task.id,
    },
  };

  const scheduledIds: string[] = [];

  try {
    if (task.repeatMode === 'once' && task.specificDate) {
      const targetDate = parseDateKey(task.specificDate);
      targetDate.setHours(hour, minute, second, 0);
      if (targetDate.getTime() > Date.now() + 1500) {
        const id = await Notifications.scheduleNotificationAsync({
          content,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: targetDate,
            delivery: 'alarmClock',
            channelId: Platform.OS === 'android' ? channelId : undefined,
          },
        });
        scheduledIds.push(id);
      }
    } else if (second > 0) {
      // Exact-second recurring alarms: schedule the next 7 exact occurrences
      const allowed =
        task.repeatMode === 'weekdays' ? (task.weekdays ?? []) : null;
      const dates = getUpcomingExactDates(hour, minute, second, allowed, 7);
      for (const exactDate of dates) {
        const id = await Notifications.scheduleNotificationAsync({
          content,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: exactDate,
            delivery: 'alarmClock',
            channelId: Platform.OS === 'android' ? channelId : undefined,
          },
        });
        scheduledIds.push(id);
      }
    } else if (task.repeatMode === 'everyday') {
      const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          delivery: 'alarmClock',
          channelId: Platform.OS === 'android' ? channelId : undefined,
        },
      });
      scheduledIds.push(id);
    } else if (task.repeatMode === 'weekdays') {
      const days = task.weekdays ?? [];
      for (const jsDay of days) {
        // Expo WeeklyTriggerInput weekday is 1 (Sunday) through 7 (Saturday)
        const expoWeekday = jsDay + 1;
        const id = await Notifications.scheduleNotificationAsync({
          content,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: expoWeekday,
            hour,
            minute,
            delivery: 'alarmClock',
            channelId: Platform.OS === 'android' ? channelId : undefined,
          },
        });
        scheduledIds.push(id);
      }
    }
  } catch (error) {
    console.warn('Failed to schedule alarm notification:', error);
  }

  return scheduledIds;
}

export async function scheduleSnoozeAlarm(
  task: DailyTask,
  minutes = 5
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const granted = await requestNotificationPermissions();
  if (!granted) return null;

  const tone = task.alarmTone ?? DEFAULT_ALARM_TONE;
  const vibration = task.alarmVibration ?? DEFAULT_VIBRATION_MODE;
  const toneOpt = getAlarmToneOption(tone);
  const vibeOpt = getVibrationOption(vibration);
  const channelId = await ensureAlarmChannel(tone, vibration);

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `⏰ Snoozed: ${task.title}`,
        body: 'Time to get started on this task!',
        sound: toneOpt.notificationSound ?? false,
        priority: 'max',
        vibrate: vibeOpt.enabled ? vibeOpt.pattern : undefined,
        color: '#E85D2A',
        interruptionLevel: 'timeSensitive',
        data: {
          type: 'task-alarm',
          taskId: task.id,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + Math.max(5, Math.round(minutes * 60)) * 1000),
        delivery: 'alarmClock',
        channelId: Platform.OS === 'android' ? channelId : undefined,
      },
    });
    return id;
  } catch (error) {
    console.warn('Failed to schedule snooze alarm:', error);
    return null;
  }
}

export async function scheduleRestTimerDoneNotification(
  seconds: number,
  label: string
): Promise<string | null> {
  if (Platform.OS === 'web' || seconds < 2) return null;
  const status = await getNotificationPermissionStatus();
  if (status !== 'granted') return null;

  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: '💪 Rest Complete!',
        body: `Next set ready — ${label}`,
        sound: 'alarm_pulse.wav',
        interruptionLevel: 'timeSensitive',
        data: { type: 'rest-timer' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(seconds)),
        repeats: false,
        channelId: Platform.OS === 'android' ? TIMER_CHANNEL_ID : undefined,
      },
    });
  } catch {
    return null;
  }
}

export async function cancelNotificationById(id: string | null): Promise<void> {
  if (Platform.OS === 'web' || !id) return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
