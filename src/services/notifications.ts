import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';
import { Platform } from 'react-native';
import type { DailyTask } from '@/types/task';
import { formatTime12h, parseDateKey, parseTime24 } from '@/utils/date';

const ALARM_CHANNEL_ID = 'daily-tasks-alarms';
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

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
    name: 'Task Alarms & Reminders',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 350, 200, 350, 200, 500],
    lightColor: '#E85D2A',
    sound: 'default',
    enableVibrate: true,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
  });

  await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_ID, {
    name: 'Workout Rest Timer',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
    lightColor: '#4F46E5',
    sound: 'default',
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

export async function scheduleTaskAlarms(task: DailyTask): Promise<string[]> {
  if (Platform.OS === 'web') return [];

  // Always clear previously scheduled notifications for this task
  await cancelTaskAlarms(task.notificationIds);

  if (!task.alarmEnabled || !task.time) {
    return [];
  }

  const parsedTime = parseTime24(task.time);
  if (!parsedTime) return [];

  const granted = await requestNotificationPermissions();
  if (!granted) return [];

  const { hour, minute } = parsedTime;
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
    sound: 'default',
    priority: 'max',
    vibrate: [0, 350, 200, 350, 200, 500],
    color: '#E85D2A',
    interruptionLevel: 'timeSensitive',
    data: {
      type: 'task-alarm',
      taskId: task.id,
    },
  };

  const scheduledIds: string[] = [];

  try {
    if (task.repeatMode === 'everyday') {
      const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          delivery: 'alarmClock',
          channelId: Platform.OS === 'android' ? ALARM_CHANNEL_ID : undefined,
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
            channelId: Platform.OS === 'android' ? ALARM_CHANNEL_ID : undefined,
          },
        });
        scheduledIds.push(id);
      }
    } else if (task.repeatMode === 'once' && task.specificDate) {
      const targetDate = parseDateKey(task.specificDate);
      targetDate.setHours(hour, minute, 0, 0);
      if (targetDate.getTime() > Date.now() + 2000) {
        const id = await Notifications.scheduleNotificationAsync({
          content,
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: targetDate,
            delivery: 'alarmClock',
            channelId: Platform.OS === 'android' ? ALARM_CHANNEL_ID : undefined,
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

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `⏰ Snoozed: ${task.title}`,
        body: 'Time to get started on this task!',
        sound: 'default',
        interruptionLevel: 'timeSensitive',
        data: {
          type: 'task-alarm',
          taskId: task.id,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(5, Math.round(minutes * 60)),
        repeats: false,
        channelId: Platform.OS === 'android' ? ALARM_CHANNEL_ID : undefined,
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
        sound: 'default',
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
