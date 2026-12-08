import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DailyLogsMap, DailyTask } from '@/types/task';

const TASKS_KEY = '@dailytasks/tasks_v1';
const LOGS_KEY = '@dailytasks/logs_v1';
const SEEDED_KEY = '@dailytasks/seeded_v1';

export async function loadTasksFromStorage(): Promise<{
  tasks: DailyTask[];
  wasSeeded: boolean;
}> {
  try {
    const [rawTasks, seededFlag] = await AsyncStorage.multiGet([
      TASKS_KEY,
      SEEDED_KEY,
    ]);
    const tasksValue = rawTasks[1];
    const wasSeeded = seededFlag[1] === 'true';

    if (tasksValue) {
      const parsed = JSON.parse(tasksValue) as DailyTask[];
      if (Array.isArray(parsed)) {
        return { tasks: parsed, wasSeeded: true };
      }
    }
    return { tasks: [], wasSeeded };
  } catch (error) {
    console.warn('Failed to load tasks:', error);
    return { tasks: [], wasSeeded: false };
  }
}

export async function saveTasksToStorage(tasks: DailyTask[]): Promise<void> {
  try {
    await AsyncStorage.multiSet([
      [TASKS_KEY, JSON.stringify(tasks)],
      [SEEDED_KEY, 'true'],
    ]);
  } catch (error) {
    console.warn('Failed to save tasks:', error);
  }
}

export async function loadLogsFromStorage(): Promise<DailyLogsMap> {
  try {
    const raw = await AsyncStorage.getItem(LOGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DailyLogsMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.warn('Failed to load daily logs:', error);
    return {};
  }
}

export async function saveLogsToStorage(logs: DailyLogsMap): Promise<void> {
  try {
    await AsyncStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch (error) {
    console.warn('Failed to save daily logs:', error);
  }
}
